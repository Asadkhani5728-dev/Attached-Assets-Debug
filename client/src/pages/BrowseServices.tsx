import { useState, useEffect, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Navigation } from "@/components/Navigation";
import { motion } from "framer-motion";
import { Search, Star, Shield, SlidersHorizontal, MapPin, TrendingUp, Navigation2, Zap, Trophy, Crown } from "lucide-react";
import { type Service } from "@shared/schema";
import { useLanguage, formatPKR } from "@/lib/language";
import { Badge } from "@/components/ui/badge";

type EnrichedService = Service & {
  provider: { id: string; fullName: string; rating: number | null; verified: boolean | null; avatar: string | null } | null;
  meta: { city: string | null; matchScore: number } | null;
  isPromoted?: boolean;
  promotionLevel?: string;
  distance?: number | null;
  availableNow?: boolean;
  isFeatured?: boolean;
  topPerformer?: boolean;
  completedJobs?: number;
  matchScore?: number;
};

function ServiceCard({ service }: { service: EnrichedService }) {
  const { t, isUrdu } = useLanguage();
  return (
    <Link href={`/services/${service.id}`}>
      <div data-testid={`card-service-${service.id}`} className="group bg-white border-2 border-[#111827] rounded-[20px] overflow-hidden shadow-skill hover:shadow-[0_6px_0_#111827] hover:translate-y-[-2px] transition-all cursor-pointer h-full flex flex-col relative">
        <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
          {service.isPromoted && (
            <div className="bg-[#FF6A00] border-2 border-[#111827] rounded-full px-3 py-1 text-[10px] font-black text-white shadow-skill-sm uppercase flex items-center gap-1 whitespace-nowrap" data-testid={`badge-sponsored-${service.id}`}>
              <TrendingUp className="w-3 h-3" />
              Sponsored
            </div>
          )}
          {service.topPerformer && (
            <div className="bg-[#F59E0B] border-2 border-[#111827] rounded-full px-3 py-1 text-[10px] font-black text-white shadow-skill-sm uppercase flex items-center gap-1 whitespace-nowrap" data-testid={`badge-top-performer-${service.id}`}>
              <Trophy className="w-3 h-3" />
              Top Performer
            </div>
          )}
          {service.isFeatured && (
            <div className="bg-[#3B82F6] border-2 border-[#111827] rounded-full px-3 py-1 text-[10px] font-black text-white shadow-skill-sm uppercase flex items-center gap-1 whitespace-nowrap" data-testid={`badge-featured-${service.id}`}>
              <Crown className="w-3 h-3" />
              Featured
            </div>
          )}
          {service.availableNow && (
            <div className="bg-[#10B981] border-2 border-[#111827] rounded-full px-3 py-1 text-[10px] font-black text-white shadow-skill-sm uppercase flex items-center gap-1 whitespace-nowrap" data-testid={`badge-available-now-${service.id}`}>
              <Zap className="w-3 h-3" />
              Available Now
            </div>
          )}
        </div>
        <div className="aspect-[16/9] overflow-hidden relative">
          {service.image ? (
            <img src={service.image} alt={service.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="w-full h-full bg-[#F6F7C4] flex items-center justify-center text-4xl">🔧</div>
          )}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            <div className="bg-white border-2 border-[#111827] rounded-full px-2.5 py-1 text-xs font-bold text-[#111827] shadow-skill-sm capitalize">
              {service.category.replace("-", " ")}
            </div>
            {(service.matchScore || service.meta?.matchScore || 0) > 0 && (
              <Badge className="bg-[#10B981] text-white border-2 border-[#111827] shadow-skill-sm font-bold">
                {t.browse.matchScore}: {service.matchScore || service.meta?.matchScore || 0}%
              </Badge>
            )}
          </div>
          <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1">
            {service.distance != null && (
              <div className="bg-[#3B82F6]/90 backdrop-blur-sm border-2 border-[#111827] rounded-lg px-2 py-1 flex items-center gap-1 shadow-skill-sm">
                <Navigation2 className="w-3 h-3 text-white" />
                <span data-testid={`text-distance-${service.id}`} className="text-[10px] font-bold text-white">{service.distance} {t.browse.kmAway}</span>
              </div>
            )}
            {service.meta?.city && (
              <div className="bg-white/90 backdrop-blur-sm border-2 border-[#111827] rounded-lg px-2 py-1 flex items-center gap-1 shadow-skill-sm">
                <MapPin className="w-3 h-3 text-[#FF6A00]" />
                <span className="text-[10px] font-bold text-[#111827]">{service.meta.city}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <h3 className="font-display font-black text-[#111827] text-lg mb-1 line-clamp-1">{service.title}</h3>
          <p className="text-[#6B7280] text-sm leading-relaxed mb-3 line-clamp-2">{service.description}</p>

          <div className="mt-auto space-y-3">
            {service.provider && (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#F6F7C4] border-2 border-[#111827] flex items-center justify-center text-xs font-bold text-[#111827]">
                  {service.provider.fullName.charAt(0)}
                </div>
                <span className="text-sm text-[#374151] font-medium">{service.provider.fullName}</span>
                {service.provider.verified && <Shield className="w-3.5 h-3.5 text-[#3B82F6]" />}
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#FF6A00] text-[#FF6A00]" />
                <span className="font-bold text-[#111827] text-sm">{service.rating?.toFixed(1) || "New"}</span>
                {service.reviewCount! > 0 && <span className="text-[#6B7280] text-xs">({service.reviewCount})</span>}
              </div>
              <div className="text-right">
                <span className="font-black text-[#FF6A00] text-lg">{formatPKR(service.price)}</span>
                <span className="text-xs text-[#6B7280]">/{service.priceUnit === "hour" ? (isUrdu ? "گھنٹہ" : "hr") : (isUrdu ? "کام" : "fixed")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

function ServiceCardSkeleton() {
  return (
    <div className="bg-white border-2 border-[#E5E7EB] rounded-[20px] overflow-hidden animate-pulse">
      <div className="aspect-[16/9] bg-[#F3F4F6]" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-[#F3F4F6] rounded-lg w-3/4" />
        <div className="h-4 bg-[#F3F4F6] rounded-lg w-full" />
        <div className="h-4 bg-[#F3F4F6] rounded-lg w-2/3" />
        <div className="flex justify-between pt-2">
          <div className="h-4 bg-[#F3F4F6] rounded-lg w-16" />
          <div className="h-6 bg-[#F3F4F6] rounded-lg w-20" />
        </div>
      </div>
    </div>
  );
}

export default function BrowseServicesPage() {
  const { t, isUrdu } = useLanguage();
  const [location] = useLocation();
  const params = new URLSearchParams(location.includes("?") ? location.split("?")[1] : "");

  const [search, setSearch] = useState(params.get("search") || "");
  const [searchInput, setSearchInput] = useState(params.get("search") || "");
  const [category, setCategory] = useState(params.get("category") || "all");
  const [city, setCity] = useState(params.get("city") || "all");
  const [sort, setSort] = useState("recommended");
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState(100000);
  const [minRating, setMinRating] = useState(0);
  const [availableNow, setAvailableNow] = useState(false);
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "granted" | "denied">("idle");

  useEffect(() => {
    if ("geolocation" in navigator) {
      setLocationStatus("loading");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLat(pos.coords.latitude);
          setUserLng(pos.coords.longitude);
          setLocationStatus("granted");
        },
        () => {
          setLocationStatus("denied");
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  const CITIES = [
    { id: "all", label: t.browse.anyCity },
    { id: "Karachi", label: t.browse.karachi },
    { id: "Lahore", label: t.browse.lahore },
    { id: "Islamabad", label: t.browse.islamabad },
    { id: "Rawalpindi", label: t.browse.rawalpindi },
    { id: "Faisalabad", label: t.browse.faisalabad },
    { id: "Multan", label: t.browse.multan },
    { id: "Peshawar", label: t.browse.peshawar },
    { id: "Quetta", label: t.browse.quetta },
    { id: "Sialkot", label: t.browse.sialkot },
    { id: "Gujranwala", label: t.browse.gujranwala },
  ];

  const CATEGORIES = [
    { id: "all", label: t.browse.allServices, emoji: "🔍" },
    { id: "cleaning", label: t.browse.cleaning, emoji: "🧹" },
    { id: "electrical", label: t.browse.electrical, emoji: "⚡" },
    { id: "plumbing", label: t.browse.plumbing, emoji: "🔧" },
    { id: "moving", label: t.browse.moving, emoji: "📦" },
    { id: "assembly", label: t.browse.assembly, emoji: "🪑" },
    { id: "tv-mounting", label: t.browse.tvMounting, emoji: "📺" },
  ];

  const SORT_OPTIONS = [
    { value: "recommended", label: isUrdu ? "تجویز کردہ" : "Recommended" },
    { value: "nearest", label: t.browse.nearest, disabled: locationStatus !== "granted" },
    { value: "rating", label: t.browse.highestRated },
    { value: "match", label: isUrdu ? "بہترین میچ" : "Best Match" },
    { value: "price-asc", label: t.browse.priceLowHigh },
    { value: "price-desc", label: t.browse.priceHighLow },
  ];

  const queryKey = ["/api/services", category, search, maxPrice, minRating, city, userLat, userLng, sort, availableNow];
  const { data: services = [], isLoading } = useQuery<EnrichedService[]>({
    queryKey,
    queryFn: async () => {
      const p = new URLSearchParams();
      if (category && category !== "all") p.set("category", category);
      if (search) p.set("search", search);
      if (city && city !== "all") p.set("city", city);
      if (maxPrice < 100000) p.set("maxPrice", String(maxPrice));
      if (minRating > 0) p.set("minRating", String(minRating));
      if (availableNow) p.set("availableNow", "true");
      if (userLat != null && userLng != null) {
        p.set("userLat", String(userLat));
        p.set("userLng", String(userLng));
      }
      if (sort === "nearest") p.set("sortBy", "nearest");
      const res = await fetch(`/api/services?${p.toString()}`);
      return res.json();
    },
  });

  const sorted = [...services].sort((a, b) => {
    if (sort === "recommended" || sort === "nearest") return 0;
    if (sort === "match") return (b.matchScore || b.meta?.matchScore || 0) - (a.matchScore || a.meta?.matchScore || 0);
    if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return 0;
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Navigation />

      <div className="pt-[72px] bg-[#F6F7C4] border-b-2 border-[#111827]">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
          <div className="max-w-[1200px] mx-auto">
            <h1 className="font-display font-black text-[clamp(24px,3vw,40px)] text-[#111827] mb-4">
              {t.browse.title} <span className="text-[#FF6A00]">{t.browse.services}</span>
            </h1>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9CA3AF]" />
                <input
                  data-testid="input-search"
                  type="text"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder={t.browse.searchPlaceholder}
                  className="w-full pl-11 pr-4 py-3 border-2 border-[#111827] rounded-xl bg-white text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] transition-colors shadow-skill-sm font-medium"
                />
              </div>
              <button type="submit" data-testid="button-search" className="px-5 py-3 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill hover:shadow-skill-hover hover:translate-y-[1px] transition-all">
                {t.browse.search}
              </button>
              <button
                type="button"
                data-testid="button-filters"
                onClick={() => setShowFilters(s => !s)}
                className={`px-4 py-3 border-2 border-[#111827] rounded-xl font-semibold shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all flex items-center gap-2 ${showFilters ? "bg-[#111827] text-white" : "bg-white text-[#111827]"}`}
              >
                <SlidersHorizontal className="w-5 h-5" />
                {t.browse.filters}
              </button>
            </form>

            {showFilters && (
              <div className="mt-4 bg-white border-2 border-[#111827] rounded-2xl p-5 shadow-skill-sm">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div>
                    <label className="block text-sm font-bold text-[#111827] mb-2">{t.browse.city}</label>
                    <select
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      data-testid="filter-city"
                      className="w-full px-3 py-2 border-2 border-[#111827] rounded-xl text-sm font-semibold text-[#111827] bg-white focus:outline-none"
                    >
                      {CITIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#111827] mb-2">
                      {t.browse.maxPrice}: {maxPrice >= 100000 ? t.browse.any : formatPKR(maxPrice)}
                    </label>
                    <input type="range" min={1000} max={100000} step={1000} value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} className="w-full accent-[#FF6A00]" data-testid="filter-max-price" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#111827] mb-2">{t.browse.minRating}: {minRating === 0 ? t.browse.any : `${minRating}+`}</label>
                    <div className="flex gap-2 flex-wrap">
                      {[0, 4, 4.5, 4.8].map(r => (
                        <button key={r} onClick={() => setMinRating(r)} data-testid={`filter-rating-${r}`}
                          className={`px-3 py-1.5 border-2 border-[#111827] rounded-lg text-sm font-semibold transition-all ${minRating === r ? "bg-[#FF6A00] text-white" : "bg-white text-[#111827]"}`}>
                          {r === 0 ? t.browse.any : `${r}+`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#111827] mb-2">{isUrdu ? "ابھی دستیاب" : "Available Now"}</label>
                    <button
                      type="button"
                      data-testid="filter-available-now"
                      onClick={() => setAvailableNow(v => !v)}
                      className={`flex items-center gap-2 px-4 py-2 border-2 border-[#111827] rounded-xl text-sm font-semibold transition-all ${availableNow ? "bg-[#10B981] text-white" : "bg-white text-[#111827]"}`}
                    >
                      <Zap className="w-4 h-4" />
                      {isUrdu ? "ابھی دستیاب" : "Available Now"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex gap-3 overflow-x-auto pb-2 mb-6 scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                data-testid={`filter-category-${cat.id}`}
                onClick={() => setCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 border-2 border-[#111827] rounded-xl font-semibold text-sm whitespace-nowrap transition-all shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] ${category === cat.id ? "bg-[#111827] text-white" : "bg-white text-[#111827]"}`}
              >
                <span>{cat.emoji}</span>
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <p className="text-[#6B7280] font-medium">
              {isLoading ? t.browse.loading : `${sorted.length} ${sorted.length !== 1 ? t.browse.servicesFound : t.browse.serviceFound}`}
            </p>
            <div className="flex items-center gap-3">
              {locationStatus === "loading" && (
                <span className="text-xs text-[#6B7280] flex items-center gap-1">
                  <Navigation2 className="w-3 h-3 animate-pulse" />
                  {t.browse.locating}
                </span>
              )}
              {locationStatus === "granted" && (
                <span className="text-xs text-[#10B981] flex items-center gap-1" data-testid="text-location-active">
                  <Navigation2 className="w-3 h-3" />
                  GPS
                </span>
              )}
              <span className="text-sm text-[#6B7280]">{t.browse.sort}</span>
              <select value={sort} onChange={e => setSort(e.target.value)} data-testid="select-sort"
                className="px-3 py-2 border-2 border-[#111827] rounded-xl text-sm font-semibold text-[#111827] bg-white focus:outline-none">
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => <ServiceCardSkeleton key={i} />)}
            </div>
          ) : sorted.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="font-display font-black text-2xl text-[#111827] mb-2">{t.browse.noServicesFound}</h3>
              <p className="text-[#6B7280]">{t.browse.tryAdjusting}</p>
              <button onClick={() => { setSearch(""); setSearchInput(""); setCategory("all"); setCity("all"); setAvailableNow(false); }} className="mt-4 px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover transition-all">
                {t.browse.clearFilters}
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {sorted.map((service, i) => (
                <motion.div key={service.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <ServiceCard service={service} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
