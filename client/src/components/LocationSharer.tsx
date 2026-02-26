import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/lib/language";
import { Navigation2, Radio, XCircle } from "lucide-react";

interface LocationSharerProps {
  providerId: string;
  onStop: () => void;
}

export default function LocationSharer({ providerId, onStop }: LocationSharerProps) {
  const { isUrdu } = useLanguage();
  const [isSharing, setIsSharing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [error, setError] = useState<string>("");
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sendLocation = async (lat: number, lng: number) => {
    try {
      await fetch("/api/tracking/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId, lat, lng }),
      });
      setLastUpdate(new Date().toLocaleTimeString());
    } catch {}
  };

  const startSharing = () => {
    if (!("geolocation" in navigator)) {
      setError(isUrdu ? "مقام دستیاب نہیں" : "Geolocation not available");
      return;
    }

    setIsSharing(true);
    setError("");

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        sendLocation(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setError(isUrdu ? "مقام تک رسائی سے انکار" : "Location access denied");
        setIsSharing(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  };

  const stopSharing = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsSharing(false);
    onStop();
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  if (!isSharing) {
    return (
      <button
        onClick={startSharing}
        data-testid="button-share-location"
        className="px-3 py-1.5 bg-[#3B82F6] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all flex items-center gap-1.5"
      >
        <Navigation2 className="w-3.5 h-3.5" />
        {isUrdu ? "مقام شیئر کریں" : "Share Location"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#22C55E]/10 text-[#22C55E] text-xs font-bold border-2 border-[#22C55E] rounded-lg">
        <Radio className="w-3 h-3 animate-pulse" />
        {isUrdu ? "مقام شیئر ہو رہا ہے" : "Sharing Live"}
        {lastUpdate && <span className="text-[#6B7280] font-normal ml-1">({lastUpdate})</span>}
      </span>
      <button
        onClick={stopSharing}
        data-testid="button-stop-sharing"
        className="px-2 py-1.5 bg-[#EF4444] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all"
      >
        <XCircle className="w-3.5 h-3.5" />
      </button>
      {error && <span className="text-[#EF4444] text-xs">{error}</span>}
    </div>
  );
}
