import { useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "@/lib/language";
import { MapPin, Navigation2, Clock, X, Radio } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface LiveTrackerProps {
  providerId: string;
  providerName: string;
  bookingAddress: string;
  onClose: () => void;
}

export default function LiveTracker({ providerId, providerName, bookingAddress, onClose }: LiveTrackerProps) {
  const { isUrdu } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const providerMarkerRef = useRef<L.Marker | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const [providerLocation, setProviderLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [customerLocation, setCustomerLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [isProviderActive, setIsProviderActive] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected">("connecting");

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCustomerLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setCustomerLocation({ lat: 31.5204, lng: 74.3587 }),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  useEffect(() => {
    const eventSource = new EventSource(`/api/tracking/stream/${providerId}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.connected) {
          setConnectionStatus("connected");
          return;
        }
        if (data.lat && data.lng) {
          setProviderLocation({ lat: data.lat, lng: data.lng });
          setIsProviderActive(true);
        }
      } catch {}
    };

    eventSource.onerror = () => {
      setConnectionStatus("disconnected");
    };

    return () => eventSource.close();
  }, [providerId]);

  const fetchETA = useCallback(async () => {
    if (!customerLocation) return;
    try {
      const res = await fetch(`/api/tracking/eta/${providerId}?customerLat=${customerLocation.lat}&customerLng=${customerLocation.lng}`);
      const data = await res.json();
      if (data.active) {
        setDistanceKm(data.distanceKm);
        setEtaMinutes(data.etaMinutes);
        setIsProviderActive(true);
        if (data.lat && data.lng) {
          setProviderLocation({ lat: data.lat, lng: data.lng });
        }
      } else {
        setIsProviderActive(false);
      }
    } catch {}
  }, [providerId, customerLocation]);

  useEffect(() => {
    fetchETA();
    const interval = setInterval(fetchETA, 10000);
    return () => clearInterval(interval);
  }, [fetchETA]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) return;

    const defaultCenter: [number, number] = customerLocation
      ? [customerLocation.lat, customerLocation.lng]
      : [31.5204, 74.3587];

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
    }).setView(defaultCenter, 13);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    if (customerLocation) {
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setLatLng([customerLocation.lat, customerLocation.lng]);
      } else {
        const customerIcon = L.divIcon({
          className: "custom-marker",
          html: `<div style="width:36px;height:36px;border-radius:50%;background:#3B82F6;border:3px solid #111827;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.3)"><svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><circle cx="12" cy="12" r="4"/></svg></div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });
        customerMarkerRef.current = L.marker([customerLocation.lat, customerLocation.lng], { icon: customerIcon })
          .addTo(mapRef.current!)
          .bindPopup(isUrdu ? "آپ کا مقام" : "Your Location");
      }
    }

    if (providerLocation && isProviderActive) {
      if (providerMarkerRef.current) {
        providerMarkerRef.current.setLatLng([providerLocation.lat, providerLocation.lng]);
      } else {
        const providerIcon = L.divIcon({
          className: "custom-marker",
          html: `<div style="width:40px;height:40px;border-radius:50%;background:#FF6A00;border:3px solid #111827;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.3);animation:pulse 2s infinite"><svg width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3" fill="#FF6A00"/></svg></div>`,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        });
        providerMarkerRef.current = L.marker([providerLocation.lat, providerLocation.lng], { icon: providerIcon })
          .addTo(mapRef.current!)
          .bindPopup(providerName);
      }

      if (customerLocation) {
        if (routeLineRef.current) {
          routeLineRef.current.setLatLngs([
            [customerLocation.lat, customerLocation.lng],
            [providerLocation.lat, providerLocation.lng],
          ]);
        } else {
          routeLineRef.current = L.polyline(
            [
              [customerLocation.lat, customerLocation.lng],
              [providerLocation.lat, providerLocation.lng],
            ],
            { color: "#FF6A00", weight: 3, dashArray: "10, 10", opacity: 0.8 }
          ).addTo(mapRef.current!);
        }

        const bounds = L.latLngBounds(
          [customerLocation.lat, customerLocation.lng],
          [providerLocation.lat, providerLocation.lng]
        );
        mapRef.current!.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
      }
    }
  }, [providerLocation, customerLocation, isProviderActive, providerName, isUrdu]);

  const formatETA = (minutes: number) => {
    if (minutes < 60) return isUrdu ? `${minutes} منٹ` : `${minutes} min`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return isUrdu ? `${hrs} گھنٹہ ${mins} منٹ` : `${hrs}h ${mins}m`;
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-[#111827] rounded-[20px] w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-skill flex flex-col">
        <div className="bg-[#111827] p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FF6A00] flex items-center justify-center border-2 border-white">
              <Navigation2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-display font-black text-white text-lg">
                {isUrdu ? "لائیو ٹریکنگ" : "Live Tracking"}
              </h3>
              <p className="text-white/60 text-xs">{providerName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${
              isProviderActive ? "bg-[#22C55E]/20 text-[#22C55E]" : "bg-[#6B7280]/20 text-[#9CA3AF]"
            }`}>
              <Radio className="w-3 h-3" />
              {isProviderActive ? (isUrdu ? "آن لائن" : "Live") : (isUrdu ? "آف لائن" : "Offline")}
            </div>
            <button onClick={onClose} data-testid="button-close-tracker" className="text-white/60 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isProviderActive && (distanceKm != null || etaMinutes != null) && (
          <div className="bg-[#F6F7C4] border-b-2 border-[#111827] px-4 py-3 flex items-center justify-around">
            {distanceKm != null && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#3B82F6] flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-[10px] text-[#6B7280] font-medium uppercase">{isUrdu ? "فاصلہ" : "Distance"}</div>
                  <div className="font-black text-[#111827] text-lg" data-testid="text-tracking-distance">{distanceKm} km</div>
                </div>
              </div>
            )}
            {etaMinutes != null && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#FF6A00] flex items-center justify-center">
                  <Clock className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-[10px] text-[#6B7280] font-medium uppercase">{isUrdu ? "پہنچنے کا وقت" : "ETA"}</div>
                  <div className="font-black text-[#111827] text-lg" data-testid="text-tracking-eta">{formatETA(etaMinutes)}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {!isProviderActive && (
          <div className="bg-[#FFFBEB] border-b-2 border-[#F59E0B] px-4 py-3 text-center">
            <p className="text-[#92400E] text-sm font-medium">
              {isUrdu
                ? "سروس فراہم کنندہ نے ابھی تک اپنا مقام شیئر نہیں کیا۔ براہ کرم انتظار کریں..."
                : "Provider hasn't shared their location yet. Please wait..."}
            </p>
          </div>
        )}

        <div ref={mapContainerRef} className="flex-1 min-h-[350px]" data-testid="map-live-tracker" />

        <div className="bg-[#F9FAFB] border-t-2 border-[#E5E7EB] px-4 py-3 flex items-center justify-between text-xs text-[#6B7280]">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {bookingAddress}
          </span>
          <span className={`flex items-center gap-1 ${connectionStatus === "connected" ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
            <div className={`w-2 h-2 rounded-full ${connectionStatus === "connected" ? "bg-[#22C55E]" : "bg-[#EF4444]"}`} />
            {connectionStatus === "connected" ? (isUrdu ? "جڑا ہوا" : "Connected") : (isUrdu ? "منقطع" : "Reconnecting...")}
          </span>
        </div>
      </div>
    </div>
  );
}
