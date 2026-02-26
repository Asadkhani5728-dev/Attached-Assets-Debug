import { useState, type FormEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Navigation } from "@/components/Navigation";
import { useAuth } from "@/App";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage, formatPKR } from "@/lib/language";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Package, Calendar, LogOut,
  CheckCircle, Clock, AlertCircle, XCircle, Plus, DollarSign,
  TrendingUp, Loader2, ArrowRight, Briefcase, X, Star, Image, Camera, FileCheck,
  Navigation2, MapPin, Trophy, Zap, Shield, Trash2, Save
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { lazy, Suspense } from "react";

const LiveTracker = lazy(() => import("@/components/LiveTracker"));
const LocationSharer = lazy(() => import("@/components/LocationSharer"));

const BASE_CATEGORIES = [
  { id: "cleaning", emoji: "🧹" },
  { id: "electrical", emoji: "⚡" },
  { id: "plumbing", emoji: "🔧" },
  { id: "moving", emoji: "📦" },
  { id: "assembly", emoji: "🪑" },
  { id: "tv-mounting", emoji: "📺" },
  { id: "custom", emoji: "✏️" },
];

const CATEGORY_LABELS: Record<string, string> = {
  cleaning: "Cleaning",
  electrical: "Electrical",
  plumbing: "Plumbing",
  moving: "Moving",
  assembly: "Assembly",
  "tv-mounting": "TV Mounting",
  custom: "Other (Custom)",
};

function StatusBadge({ status }: { status: string }) {
  const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle }> = {
    pending: { label: "Pending", color: "#F59E0B", bg: "#FFFBEB", icon: Clock },
    accepted: { label: "Accepted", color: "#3B82F6", bg: "#EFF6FF", icon: CheckCircle },
    in_progress: { label: "In Progress", color: "#8B5CF6", bg: "#F5F3FF", icon: TrendingUp },
    completed: { label: "Completed", color: "#22C55E", bg: "#F0FDF4", icon: CheckCircle },
    cancelled: { label: "Cancelled", color: "#EF4444", bg: "#FEF2F2", icon: XCircle },
  };
  const cfg = STATUS_CONFIG[status] || { label: status, color: "#6B7280", bg: "#F9FAFB", icon: AlertCircle };
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 border-[#111827]" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const LEADERBOARD_CITIES = [
  { id: "Karachi", label: "Karachi" },
  { id: "Lahore", label: "Lahore" },
  { id: "Islamabad", label: "Islamabad" },
  { id: "Rawalpindi", label: "Rawalpindi" },
  { id: "Faisalabad", label: "Faisalabad" },
  { id: "Multan", label: "Multan" },
  { id: "Peshawar", label: "Peshawar" },
  { id: "Quetta", label: "Quetta" },
  { id: "Sialkot", label: "Sialkot" },
  { id: "Gujranwala", label: "Gujranwala" },
];

const LIVE_STATUSES = [
  { key: "on_the_way", label: "On the Way", icon: Navigation2 },
  { key: "arrived", label: "Arrived", icon: MapPin },
  { key: "in_progress", label: "In Progress", icon: TrendingUp },
  { key: "completed", label: "Completed", icon: CheckCircle },
];

function LiveStatusBadge({ liveStatus }: { liveStatus: { status: string; updatedAt: string } | null }) {
  if (!liveStatus || !liveStatus.status) return null;
  const cfg: Record<string, { label: string; color: string; bg: string }> = {
    on_the_way: { label: "On the Way", color: "#3B82F6", bg: "#EFF6FF" },
    arrived: { label: "Arrived", color: "#8B5CF6", bg: "#F5F3FF" },
    in_progress: { label: "In Progress", color: "#F59E0B", bg: "#FFFBEB" },
    completed: { label: "Completed", color: "#22C55E", bg: "#F0FDF4" },
  };
  const c = cfg[liveStatus.status] || { label: liveStatus.status, color: "#6B7280", bg: "#F9FAFB" };
  return (
    <span data-testid={`badge-live-status-${liveStatus.status}`} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 border-[#111827]" style={{ backgroundColor: c.bg, color: c.color }}>
      <Zap className="w-3 h-3" />
      {c.label}
    </span>
  );
}

const EMPTY_SERVICE_FORM = {
  title: "",
  category: "cleaning",
  customCategory: "",
  description: "",
  price: "",
  priceUnit: "fixed" as "fixed" | "hour",
  location: "",
  imageUrl: "",
  tags: "",
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"overview" | "bookings" | "services" | "promote" | "packages" | "availability" | "leaderboard">("overview");
  const [showAddService, setShowAddService] = useState(false);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM);
  const [selectedPromo, setSelectedPromo] = useState<string | null>(null);
  const [promoPaymentMethod, setPromoPaymentMethod] = useState<string>("cash");
  const [selectedBookingForProof, setSelectedBookingForProof] = useState<any>(null);
  const [proofForm, setProofForm] = useState({ beforePhotoUrl: "", afterPhotoUrl: "", videoUrl: "", description: "" });
  const [viewingProof, setViewingProof] = useState<any>(null);
  const [trackingBooking, setTrackingBooking] = useState<any>(null);
  const [sharingLocationFor, setSharingLocationFor] = useState<Set<string>>(new Set());
  const [packageForm, setPackageForm] = useState({ title: "", price: "", description: "" });
  const [availabilityForm, setAvailabilityForm] = useState({
    availableDays: [] as string[],
    availableTimeStart: "09:00",
    availableTimeEnd: "17:00",
    availableNow: false,
  });
  const [availabilityLoaded, setAvailabilityLoaded] = useState(false);
  const [leaderboardCity, setLeaderboardCity] = useState("Karachi");

  if (!user) {
    return (
      <div className="min-h-screen bg-white" style={{ fontFamily: "Outfit, sans-serif" }}>
        <Navigation />
        <div className="pt-[72px] flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="text-5xl">🔐</div>
          <h2 className="font-display font-black text-2xl text-[#111827]">{t.dashboard.signInContinue}</h2>
          <Link href="/"><button className="px-6 py-3 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm transition-all">{t.dashboard.goHome}</button></Link>
        </div>
      </div>
    );
  }

  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats", user.id, user.role],
    queryFn: async () => {
      const res = await fetch(`/api/dashboard/stats?userId=${user.id}&role=${user.role}`);
      return res.json();
    },
  });

  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ["/api/bookings", user.id, user.role],
    queryFn: async () => {
      const res = await fetch(`/api/bookings?userId=${user.id}&role=${user.role}`);
      return res.json();
    },
  });

  const { data: myServices = [], isLoading: servicesLoading } = useQuery({
    queryKey: ["/api/providers", user.id, "services"],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${user.id}/services`);
      return res.json();
    },
    enabled: user.role === "provider",
  });

  const { data: providerMeta, isLoading: metaLoading } = useQuery({
    queryKey: ["/api/providers", user.id, "meta"],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${user.id}/meta`);
      return res.json();
    },
    enabled: user.role === "provider",
  });

  const { data: packages = [], isLoading: packagesLoading } = useQuery<any[]>({
    queryKey: ["/api/providers", user.id, "packages"],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${user.id}/packages`);
      return res.json();
    },
    enabled: user.role === "provider",
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery<any[]>({
    queryKey: ["/api/leaderboard", leaderboardCity],
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard/${leaderboardCity}`);
      return res.json();
    },
    enabled: !!leaderboardCity,
  });

  if (providerMeta && !availabilityLoaded) {
    setAvailabilityForm({
      availableDays: providerMeta.availableDays || [],
      availableTimeStart: providerMeta.availableTimeStart || "09:00",
      availableTimeEnd: providerMeta.availableTimeEnd || "17:00",
      availableNow: providerMeta.availableNow || false,
    });
    setAvailabilityLoaded(true);
  }

  const createPackage = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/providers/${user.id}/packages`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "packages"] });
      setPackageForm({ title: "", price: "", description: "" });
      toast({ title: "Package created!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deletePackage = useMutation({
    mutationFn: (pkgId: string) => apiRequest("DELETE", `/api/providers/${user.id}/packages/${pkgId}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "packages"] });
      toast({ title: "Package deleted" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const saveAvailability = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/providers/${user.id}/meta`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "meta"] });
      toast({ title: "Availability saved!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateLiveStatus = useMutation({
    mutationFn: ({ bookingId, status }: { bookingId: string; status: string }) => apiRequest("PATCH", `/api/bookings/${bookingId}/live-status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Live status updated!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiRequest("PATCH", `/api/bookings/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Booking updated!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteService = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/services/${id}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "services"] });
      toast({ title: "Service deleted" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const submitProof = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest("POST", `/api/bookings/${id}/proof`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setSelectedBookingForProof(null);
      setProofForm({ beforePhotoUrl: "", afterPhotoUrl: "", videoUrl: "", description: "" });
      toast({ title: "Job marked as complete!", description: "Proof has been uploaded successfully." });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const fetchProof = async (bookingId: string) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/proof`);
      if (!res.ok) throw new Error("Proof not found");
      const data = await res.json();
      setViewingProof(data);
    } catch (e: any) {
      toast({ title: "No proof available", description: "Proof has not been uploaded for this booking yet.", variant: "destructive" });
    }
  };

  const createService = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/services", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "services"] });
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      setShowAddService(false);
      setServiceForm(EMPTY_SERVICE_FORM);
      toast({ title: "Service submitted!", description: "Your service listing is pending admin approval. It will go live once approved." });
    },
    onError: (e: any) => toast({ title: "Failed to create service", description: e.message, variant: "destructive" }),
  });

  const { data: myPromotions = [] } = useQuery<any[]>({ queryKey: ["/api/promotions/my", user.id], queryFn: () => fetch(`/api/promotions/my/${user.id}`).then(r => r.json()) });
  const pendingPromo = myPromotions.find((p: any) => p.status === "pending_payment");

  const promoteService = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/promotions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/promotions/my", user.id] });
      toast({ title: "Promotion request submitted!", description: "Your promotion will be activated once payment is verified by admin." });
      setSelectedPromo(null);
    },
    onError: (e: any) => toast({ title: "Failed to submit promotion request", description: e.message, variant: "destructive" }),
  });

  const handleCreateService = (e: FormEvent) => {
    e.preventDefault();
    const tagList = serviceForm.tags ? serviceForm.tags.split(",").map(t => t.trim()).filter(Boolean) : [];
    const resolvedCategory = serviceForm.category === "custom" ? (serviceForm.customCategory.trim() || "other") : serviceForm.category;
    createService.mutate({
      providerId: user.id,
      title: serviceForm.title,
      category: resolvedCategory,
      description: serviceForm.description,
      price: Number(serviceForm.price),
      priceUnit: serviceForm.priceUnit,
      location: serviceForm.location || "Pakistan",
      image: serviceForm.imageUrl || null,
      tags: tagList,
      available: true,
    });
  };

  const categories = BASE_CATEGORIES.map(c => ({
    ...c,
    label: c.id === "custom" ? t.dashboard.otherCustom : (CATEGORY_LABELS[c.id] || c.id),
  }));

  const navItems = [
    { id: "overview", label: t.dashboard.overview, icon: LayoutDashboard },
    { id: "bookings", label: t.dashboard.bookings, icon: Calendar },
    ...(user.role === "provider" ? [
      { id: "services", label: t.dashboard.myServices, icon: Package },
      { id: "packages", label: "Packages", icon: Shield },
      { id: "availability", label: "Availability", icon: Clock },
      { id: "promote", label: "Promote", icon: TrendingUp }
    ] : []),
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  const statCards = [
    { label: t.dashboard.totalBookings, value: stats?.total || 0, icon: Calendar, color: "#EAF7FF" },
    { label: t.dashboard.completed, value: stats?.completed || 0, icon: CheckCircle, color: "#F0FDF4" },
    { label: t.dashboard.pending, value: stats?.pending || 0, icon: Clock, color: "#FFFBEB" },
    { label: user.role === "provider" ? t.dashboard.totalEarned : t.dashboard.totalSpent, value: formatPKR(stats?.totalRevenue || 0), icon: DollarSign, color: "#FDF4FF" },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB]" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Navigation />

      <div className="pt-[72px]">
        <div className="bg-[#111827] border-b-2 border-[#111827] px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-white/60 text-sm font-medium mb-1">{t.dashboard.welcomeBack}</div>
              <h1 className="font-display font-black text-[clamp(20px,3vw,32px)] text-white" data-testid="text-dashboard-name">
                {user.fullName}
              </h1>
              <div className="inline-flex items-center gap-1.5 mt-2 bg-[#FF6A00] rounded-full px-3 py-1 text-xs font-bold text-white capitalize">
                <Briefcase className="w-3 h-3" />
                {user.role}
              </div>
            </div>
            <div className="flex gap-3">
              {user.role === "provider" && (
                <button onClick={() => { setActiveTab("services"); setShowAddService(true); }} className="px-4 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#FF6A00] rounded-xl shadow-[0_3px_0_#cc5500] hover:shadow-[0_2px_0_#cc5500] hover:translate-y-[1px] transition-all flex items-center gap-2 text-sm">
                  <Plus className="w-4 h-4" />
                  {t.dashboard.addService}
                </button>
              )}
              <button onClick={logout} className="px-4 py-2.5 bg-white/10 text-white font-semibold border-2 border-white/20 rounded-xl hover:bg-white/20 transition-all flex items-center gap-2 text-sm">
                <LogOut className="w-4 h-4" />
                {t.dashboard.signOut}
              </button>
            </div>
          </div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-6">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex gap-2 mb-6 border-b-2 border-[#E5E7EB] pb-1">
              {navItems.map(item => (
                <button
                  key={item.id}
                  data-testid={`tab-${item.id}`}
                  onClick={() => { setActiveTab(item.id as any); setShowAddService(false); }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-bold text-sm transition-all border-2 border-b-0 ${activeTab === item.id ? "bg-white border-[#111827] text-[#111827] -mb-[2px]" : "border-transparent text-[#6B7280] hover:text-[#111827]"}`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}
            </div>

            {/* Overview */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {statCards.map((stat, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                      <div className="bg-white border-2 border-[#111827] rounded-[20px] p-5 shadow-skill">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: stat.color }}>
                          <stat.icon className="w-5 h-5 text-[#111827]" />
                        </div>
                        <div className="font-black text-[#111827] text-2xl" data-testid={`stat-${stat.label.toLowerCase().replace(/ /g, "-")}`}>{stat.value}</div>
                        <div className="text-sm text-[#6B7280] font-medium mt-0.5">{stat.label}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="font-display font-black text-[#111827] text-lg">{t.dashboard.recentBookings}</h2>
                    <button onClick={() => setActiveTab("bookings")} className="text-sm text-[#FF6A00] font-bold flex items-center gap-1">
                      {t.dashboard.viewAll} <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  {bookingsLoading ? (
                    <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
                  ) : bookings.length === 0 ? (
                    <div className="text-center py-8">
                      <Calendar className="w-10 h-10 text-[#D1D5DB] mx-auto mb-2" />
                      <p className="text-[#6B7280] font-medium">{t.dashboard.noBookings}</p>
                      {user.role === "customer" && (
                        <Link href="/services"><button className="mt-3 px-4 py-2 bg-[#FF6A00] text-white font-bold rounded-xl border-2 border-[#111827] shadow-skill-sm text-sm">{t.dashboard.browseServices}</button></Link>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bookings.slice(0, 4).map((b: any) => (
                        <div key={b.id} className="flex items-center justify-between gap-4 p-4 bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl flex-wrap">
                          <div>
                            <div className="font-bold text-[#111827] text-sm">{b.service?.title || "Service"}</div>
                            <div className="text-xs text-[#6B7280] mt-0.5">
                              {user.role === "customer" ? `with ${b.provider?.fullName || "Provider"}` : `by ${b.customer?.fullName || "Customer"}`} · {b.scheduledDate}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="font-bold text-[#111827]">{formatPKR(b.totalPrice)}</div>
                            <StatusBadge status={b.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {user.role === "provider" && (
                  <div className="bg-[#F6F7C4] border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-display font-black text-[#111827] text-lg">Promote Your Services</h3>
                        <p className="text-[#6B7280] text-sm mt-1">Get more customers by appearing at the top of search results.</p>
                      </div>
                      <button onClick={() => { setActiveTab("promote"); }} className="px-4 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all flex items-center gap-2 text-sm">
                        <TrendingUp className="w-4 h-4" />
                        Promote Now
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Promote tab (provider only) */}
            {activeTab === "promote" && user.role === "provider" && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <h2 className="font-display font-black text-[#111827] text-xl mb-4" data-testid="text-promotion-title">Service Promotion</h2>
                  
                  {providerMeta?.isPromoted ? (
                    <div className="bg-[#F0FDF4] border-2 border-[#22C55E] rounded-xl p-4 mb-6" data-testid="status-promotion-active">
                      <div className="flex items-center gap-2 text-[#166534] font-bold">
                        <CheckCircle className="w-5 h-5" />
                        Active {providerMeta.promotionLevel.charAt(0).toUpperCase() + providerMeta.promotionLevel.slice(1)} Promotion
                      </div>
                      <p className="text-[#166534] text-sm mt-1">
                        Your services are currently being promoted. Expiry: {new Date(providerMeta.promotionExpiry!).toLocaleDateString()}
                      </p>
                    </div>
                  ) : pendingPromo ? (
                    <div className="bg-[#FFFBEB] border-2 border-[#F59E0B] rounded-xl p-4 mb-6" data-testid="status-promotion-pending">
                      <div className="flex items-center gap-2 text-[#92400E] font-bold">
                        <Clock className="w-5 h-5" />
                        Payment Verification Pending
                      </div>
                      <p className="text-[#92400E] text-sm mt-1">
                        Your <span className="capitalize font-bold">{pendingPromo.level}</span> promotion request ({formatPKR(pendingPromo.amountPaid)}) is waiting for admin to verify your payment. Once confirmed, your services will be promoted.
                      </p>
                      <div className="mt-3 p-3 bg-white/50 rounded-lg border border-[#F59E0B]/30">
                        <p className="text-xs text-[#92400E] font-medium">Payment Instructions:</p>
                        <p className="text-xs text-[#6B7280] mt-1">Send {formatPKR(pendingPromo.amountPaid)} via JazzCash/EasyPaisa to: <span className="font-bold text-[#111827]">0300-1234567</span></p>
                        <p className="text-xs text-[#6B7280]">Or bank transfer to: <span className="font-bold text-[#111827]">HBL 1234-5678-9012</span></p>
                        <p className="text-xs text-[#6B7280] mt-1">After sending, admin will verify and activate your promotion.</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[#6B7280] mb-6">Boost your visibility and reach more customers by promoting your services.</p>
                  )}

                  {!pendingPromo && !providerMeta?.isPromoted && (
                    <>
                      <div className="grid md:grid-cols-3 gap-6">
                        {[
                          { level: "basic", days: 3, price: 500, desc: "Appears above non-promoted listings" },
                          { level: "featured", days: 15, price: 1500, desc: "Appears above Basic promotions" },
                          { level: "premium", days: 30, price: 3000, desc: "Appears at the very top" },
                        ].map((plan) => (
                          <div key={plan.level} className={`border-2 rounded-2xl p-5 flex flex-col transition-all ${selectedPromo === plan.level ? "border-[#FF6A00] bg-[#FFF7ED]" : "border-[#E5E7EB] hover:border-[#111827]"}`} data-testid={`card-promo-${plan.level}`}>
                            <div className="font-display font-black text-lg capitalize">{plan.level}</div>
                            <div className="text-2xl font-black text-[#111827] mt-1">{formatPKR(plan.price)}</div>
                            <div className="text-sm text-[#6B7280] font-medium mt-1">{plan.days} Days</div>
                            <p className="text-sm mt-4 text-[#4B5563] flex-1">{plan.desc}</p>
                            <button 
                              onClick={() => setSelectedPromo(plan.level)}
                              data-testid={`button-select-promo-${plan.level}`}
                              className={`mt-6 w-full py-2.5 font-bold rounded-xl border-2 transition-all ${selectedPromo === plan.level ? "bg-[#FF6A00] text-white border-[#111827]" : "bg-white text-[#111827] border-[#111827] shadow-skill-sm hover:shadow-skill-hover"}`}
                            >
                              {selectedPromo === plan.level ? "Selected" : "Select Plan"}
                            </button>
                          </div>
                        ))}
                      </div>

                      {selectedPromo && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 pt-8 border-t-2 border-[#E5E7EB]">
                          <h3 className="font-display font-black text-[#111827] text-lg mb-4">How It Works</h3>
                          <div className="space-y-3 mb-6">
                            <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-full bg-[#FF6A00] text-white flex items-center justify-center font-bold text-sm shrink-0">1</div>
                              <div>
                                <p className="font-bold text-sm text-[#111827]">Submit Promotion Request</p>
                                <p className="text-xs text-[#6B7280]">Click below to request your selected promotion plan</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-full bg-[#FF6A00] text-white flex items-center justify-center font-bold text-sm shrink-0">2</div>
                              <div>
                                <p className="font-bold text-sm text-[#111827]">Send Payment</p>
                                <p className="text-xs text-[#6B7280]">Transfer the amount via JazzCash, EasyPaisa, or bank transfer</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-full bg-[#22C55E] text-white flex items-center justify-center font-bold text-sm shrink-0">3</div>
                              <div>
                                <p className="font-bold text-sm text-[#111827]">Admin Verifies & Activates</p>
                                <p className="text-xs text-[#6B7280]">Once payment is confirmed, your promotion goes live</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl p-4 mb-6">
                            <p className="text-sm font-bold text-[#111827]">Selected: <span className="capitalize text-[#FF6A00]">{selectedPromo}</span> Plan</p>
                            <p className="text-sm text-[#6B7280]">Amount: {formatPKR([{ level: "basic", price: 500 }, { level: "featured", price: 1500 }, { level: "premium", price: 3000 }].find(p => p.level === selectedPromo)?.price || 0)}</p>
                          </div>

                          <button
                            onClick={() => {
                              const plan = [{ level: "basic", days: 3, price: 500 }, { level: "featured", days: 15, price: 1500 }, { level: "premium", days: 30, price: 3000 }].find(p => p.level === selectedPromo);
                              if (plan) {
                                promoteService.mutate({
                                  providerId: user.id,
                                  level: plan.level,
                                  days: plan.days,
                                  amountPaid: plan.price,
                                });
                              }
                            }}
                            disabled={promoteService.isPending}
                            data-testid="button-submit-promotion"
                            className="w-full py-4 bg-[#111827] text-white font-black text-lg rounded-2xl shadow-skill hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                          >
                            {promoteService.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Submit Promotion Request"}
                          </button>
                          <p className="text-xs text-center text-[#6B7280] mt-3">Promotion will only activate after admin verifies your payment</p>
                        </motion.div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Bookings tab */}
            {activeTab === "bookings" && (
              <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                <h2 className="font-display font-black text-[#111827] text-xl mb-5">{t.dashboard.allBookings}</h2>
                {bookingsLoading ? (
                  <div className="flex justify-center py-10"><div className="w-10 h-10 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
                ) : bookings.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="w-12 h-12 text-[#D1D5DB] mx-auto mb-3" />
                    <h3 className="font-display font-black text-[#111827] text-xl mb-1">{t.dashboard.noBookings}</h3>
                    <p className="text-[#6B7280] mb-4">{user.role === "customer" ? t.dashboard.findService : t.dashboard.customerBookings}</p>
                    {user.role === "customer" && <Link href="/services"><button className="px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm">{t.dashboard.browseServices}</button></Link>}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.map((b: any) => (
                      <div key={b.id} data-testid={`booking-${b.id}`} className="border-2 border-[#E5E7EB] rounded-2xl p-5">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="flex-1">
                            <div className="font-display font-black text-[#111827] text-lg">{b.service?.title || "Service"}</div>
                            <div className="text-sm text-[#6B7280] mt-1">
                              {user.role === "customer" ? `Provider: ${b.provider?.fullName || "—"}` : `Customer: ${b.customer?.fullName || "—"}`}
                            </div>
                            <div className="flex flex-wrap gap-3 mt-2 text-sm text-[#374151]">
                              <span>📅 {b.scheduledDate} at {b.scheduledTime}</span>
                              {b.address && <span>📍 {b.address}</span>}
                              <span className="font-bold text-[#111827]">{formatPKR(b.totalPrice)}</span>
                              {b.paymentMethod && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#EAF7FF] border border-[#3B82F6] rounded-full text-[10px] font-bold text-[#3B82F6] uppercase">
                                  {b.paymentMethod.replace("_", " ")}
                                </span>
                              )}
                            </div>
                            {b.paymentMethod === "bank_transfer" && (
                              <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded-lg text-[10px] text-blue-700">
                                <p className="font-bold uppercase mb-0.5">Bank Details for Payment:</p>
                                <p>HBL Bank · SkillServ Pakistan · PK72HABB00123456789012</p>
                              </div>
                            )}
                            {b.notes && <p className="text-sm text-[#6B7280] mt-2 italic">"{b.notes}"</p>}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <StatusBadge status={b.status} />
                            {b.liveStatus && <LiveStatusBadge liveStatus={b.liveStatus} />}
                            {user.role === "provider" && b.status === "pending" && (
                              <div className="flex gap-2">
                                <button onClick={() => updateStatus.mutate({ id: b.id, status: "accepted" })} disabled={updateStatus.isPending} className="px-3 py-1.5 bg-[#22C55E] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60">{t.dashboard.accept}</button>
                                <button onClick={() => updateStatus.mutate({ id: b.id, status: "cancelled" })} disabled={updateStatus.isPending} className="px-3 py-1.5 bg-[#EF4444] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60">{t.dashboard.decline}</button>
                              </div>
                            )}
                            {user.role === "provider" && (b.status === "accepted" || b.status === "in_progress") && (
                              <Suspense fallback={null}>
                                <LocationSharer
                                  providerId={user.id}
                                  onStop={() => {
                                    setSharingLocationFor(prev => {
                                      const next = new Set(prev);
                                      next.delete(b.id);
                                      return next;
                                    });
                                  }}
                                />
                              </Suspense>
                            )}
                            {user.role === "provider" && (b.status === "accepted" || b.status === "in_progress") && (
                              <div className="flex gap-1.5 flex-wrap" data-testid={`live-status-controls-${b.id}`}>
                                {LIVE_STATUSES.map((ls) => {
                                  const currentLive = b.liveStatus?.status;
                                  const isActive = currentLive === ls.key;
                                  const LsIcon = ls.icon;
                                  return (
                                    <button
                                      key={ls.key}
                                      onClick={() => updateLiveStatus.mutate({ bookingId: b.id, status: ls.key })}
                                      disabled={updateLiveStatus.isPending}
                                      data-testid={`button-live-status-${ls.key}-${b.id}`}
                                      className={`px-2.5 py-1.5 text-[10px] font-bold border-2 rounded-lg transition-all flex items-center gap-1 disabled:opacity-60 ${isActive ? "bg-[#111827] text-white border-[#111827]" : "bg-white text-[#6B7280] border-[#E5E7EB] hover:border-[#111827]"}`}
                                    >
                                      <LsIcon className="w-3 h-3" />
                                      {ls.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            {user.role === "provider" && b.status === "accepted" && (
                              <button onClick={() => setSelectedBookingForProof(b)} className="px-3 py-1.5 bg-[#111827] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all">{t.dashboard.markComplete}</button>
                            )}
                            {user.role === "customer" && (b.status === "accepted" || b.status === "in_progress") && (
                              <button
                                onClick={() => setTrackingBooking(b)}
                                data-testid={`button-track-${b.id}`}
                                className="px-3 py-1.5 bg-[#3B82F6] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all flex items-center gap-1.5"
                              >
                                <Navigation2 className="w-3.5 h-3.5" />
                                {t.dashboard.trackProvider || "Track Provider"}
                              </button>
                            )}
                            {b.status === "completed" && (
                              <button onClick={() => fetchProof(b.id)} className="px-3 py-1.5 bg-white text-[#111827] text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all flex items-center gap-1.5">
                                <FileCheck className="w-3.5 h-3.5" />
                                View Proof
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Services tab (provider only) */}
            {activeTab === "services" && user.role === "provider" && (
              <div className="space-y-4">
                {(!providerMeta?.documentUrl || !providerMeta?.selfieUrl) && (
                  <div className="bg-[#FEF2F2] border-2 border-[#EF4444] rounded-[20px] p-5" data-testid="alert-id-verification-required">
                    <div className="flex items-center gap-2 text-[#991B1B] font-bold mb-2">
                      <AlertCircle className="w-5 h-5" />
                      ID Verification Required
                    </div>
                    <p className="text-sm text-[#991B1B] mb-3">
                      You must complete ID verification before you can create service listings. Please upload your ID document and selfie photo.
                    </p>
                    <a href="/provider-registration" className="inline-flex items-center gap-2 px-4 py-2 bg-[#111827] text-white font-bold rounded-xl text-sm hover:bg-[#374151] transition-colors" data-testid="link-provider-registration">
                      <FileCheck className="w-4 h-4" />
                      Complete Verification
                    </a>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <h2 className="font-display font-black text-[#111827] text-xl">{t.dashboard.myServices}</h2>
                  {providerMeta?.documentUrl && providerMeta?.selfieUrl ? (
                    <button onClick={() => setShowAddService(s => !s)} data-testid="button-add-service" className="flex items-center gap-2 px-4 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all text-sm">
                      {showAddService ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {showAddService ? t.serviceDetail.cancel : t.dashboard.addService}
                    </button>
                  ) : (
                    <div className="px-4 py-2.5 bg-[#E5E7EB] text-[#9CA3AF] font-bold border-2 border-[#D1D5DB] rounded-xl text-sm cursor-not-allowed" data-testid="button-add-service-disabled">
                      ID Verification Needed
                    </div>
                  )}
                </div>

                <AnimatePresence>
                  {showAddService && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <form onSubmit={handleCreateService} className="bg-[#F6F7C4] border-2 border-[#111827] rounded-[20px] p-6 shadow-skill space-y-4">
                        <h3 className="font-display font-black text-[#111827] text-lg">{t.dashboard.listNewService}</h3>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.serviceTitle} *</label>
                            <input
                              data-testid="input-service-title"
                              type="text"
                              required
                              value={serviceForm.title}
                              onChange={e => setServiceForm(f => ({ ...f, title: e.target.value }))}
                              placeholder={t.dashboard.serviceTitlePlaceholder}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.category} *</label>
                            <select
                              data-testid="select-service-category"
                              required
                              value={serviceForm.category}
                              onChange={e => setServiceForm(f => ({ ...f, category: e.target.value, customCategory: "" }))}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
                            >
                              {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
                            </select>
                          </div>
                        </div>

                        {serviceForm.category === "custom" && (
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.customCategory} *</label>
                            <input
                              data-testid="input-custom-category"
                              type="text"
                              required
                              value={serviceForm.customCategory}
                              onChange={e => setServiceForm(f => ({ ...f, customCategory: e.target.value }))}
                              placeholder={t.dashboard.customCategoryPlaceholder}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.description} *</label>
                          <textarea
                            data-testid="textarea-service-description"
                            required
                            value={serviceForm.description}
                            onChange={e => setServiceForm(f => ({ ...f, description: e.target.value }))}
                            rows={3}
                            placeholder={t.dashboard.descriptionPlaceholder}
                            className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] resize-none bg-white"
                          />
                        </div>

                        <div className="grid sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.price} *</label>
                            <input
                              data-testid="input-service-price"
                              type="number"
                              required
                              min="1"
                              value={serviceForm.price}
                              onChange={e => setServiceForm(f => ({ ...f, price: e.target.value }))}
                              placeholder="5000"
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.priceType}</label>
                            <select
                              data-testid="select-service-price-unit"
                              value={serviceForm.priceUnit}
                              onChange={e => setServiceForm(f => ({ ...f, priceUnit: e.target.value as "fixed" | "hour" }))}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
                            >
                              <option value="fixed">{t.dashboard.fixedPrice}</option>
                              <option value="hour">{t.dashboard.perHour}</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.location}</label>
                            <input
                              data-testid="input-service-location"
                              type="text"
                              value={serviceForm.location}
                              onChange={e => setServiceForm(f => ({ ...f, location: e.target.value }))}
                              placeholder={t.dashboard.locationPlaceholder}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.serviceImage}</label>
                            <input
                              data-testid="input-service-image"
                              type="url"
                              value={serviceForm.imageUrl}
                              onChange={e => setServiceForm(f => ({ ...f, imageUrl: e.target.value }))}
                              placeholder="https://..."
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.dashboard.tags}</label>
                            <input
                              data-testid="input-service-tags"
                              type="text"
                              value={serviceForm.tags}
                              onChange={e => setServiceForm(f => ({ ...f, tags: e.target.value }))}
                              placeholder={t.dashboard.tagsPlaceholder}
                              className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={createService.isPending || (serviceForm.category === "custom" && !serviceForm.customCategory.trim())}
                          data-testid="button-submit-service"
                          className="w-full py-3 bg-[#111827] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          {createService.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                          {createService.isPending ? t.dashboard.listing : t.dashboard.listService}
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

                {servicesLoading ? (
                  <div className="flex justify-center py-10"><div className="w-10 h-10 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
                ) : myServices.length === 0 && !showAddService ? (
                  <div className="bg-white border-2 border-dashed border-[#D1D5DB] rounded-[20px] p-10 text-center">
                    <Package className="w-12 h-12 text-[#D1D5DB] mx-auto mb-3" />
                    <h3 className="font-display font-black text-[#111827] text-xl mb-1">{t.dashboard.myServices}</h3>
                    <p className="text-[#6B7280] mb-4">{t.dashboard.addMoreServices}</p>
                    <button onClick={() => setShowAddService(true)} className="px-5 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm flex items-center gap-2 mx-auto">
                      <Plus className="w-4 h-4" />
                      {t.dashboard.addService}
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {myServices.map((svc: any) => (
                      <div key={svc.id} data-testid={`service-card-${svc.id}`} className="bg-white border-2 border-[#111827] rounded-[20px] overflow-hidden shadow-skill">
                        <div className="aspect-[16/9] relative">
                          {svc.image ? (
                            <img src={svc.image} alt={svc.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-[#F6F7C4] flex items-center justify-center text-3xl">🔧</div>
                          )}
                          <div className="absolute top-2 right-2 flex gap-1">
                            {svc.listingStatus === "pending_approval" ? (
                              <div className="px-2 py-1 rounded-full text-xs font-bold border-2 border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]" data-testid={`status-listing-pending-${svc.id}`}>
                                Pending Approval
                              </div>
                            ) : svc.listingStatus === "rejected" ? (
                              <div className="px-2 py-1 rounded-full text-xs font-bold border-2 border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]" data-testid={`status-listing-rejected-${svc.id}`}>
                                Rejected
                              </div>
                            ) : (
                              <div className={`px-2 py-1 rounded-full text-xs font-bold border-2 border-[#111827] ${svc.available ? "bg-[#F0FDF4] text-[#22C55E]" : "bg-[#FEF2F2] text-[#EF4444]"}`}>
                                {svc.available ? "Approved" : "Hidden"}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="p-4">
                          <h3 className="font-display font-black text-[#111827] text-base mb-1 line-clamp-1">{svc.title}</h3>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-[#6B7280] capitalize">{svc.category.replace("-", " ")}</span>
                            <span className="font-black text-[#FF6A00]">{formatPKR(svc.price)}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-3">
                            <div className="flex items-center gap-1 text-xs text-[#6B7280]">
                              <Star className="w-3 h-3 fill-[#FF6A00] text-[#FF6A00]" />
                              {svc.rating?.toFixed(1) || "New"}
                            </div>
                            <button
                              onClick={() => deleteService.mutate(svc.id)}
                              disabled={deleteService.isPending}
                              data-testid={`button-delete-service-${svc.id}`}
                              className="ml-auto px-3 py-1 bg-[#FEF2F2] text-[#EF4444] text-xs font-bold border-2 border-[#EF4444] rounded-lg hover:bg-[#EF4444] hover:text-white transition-all disabled:opacity-60"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Packages tab (provider only) */}
            {activeTab === "packages" && user.role === "provider" && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <h2 className="font-display font-black text-[#111827] text-xl mb-5" data-testid="text-packages-title">Service Packages</h2>
                  <form
                    onSubmit={(e: FormEvent) => {
                      e.preventDefault();
                      if (!packageForm.title || !packageForm.price || !packageForm.description) return;
                      createPackage.mutate({ title: packageForm.title, price: Number(packageForm.price), description: packageForm.description });
                    }}
                    className="bg-[#F6F7C4] border-2 border-[#111827] rounded-2xl p-5 mb-6 space-y-4"
                  >
                    <h3 className="font-display font-black text-[#111827] text-base">Add Package</h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#111827] mb-1.5">Title *</label>
                        <input
                          data-testid="input-package-title"
                          type="text"
                          required
                          value={packageForm.title}
                          onChange={e => setPackageForm(f => ({ ...f, title: e.target.value }))}
                          placeholder="e.g. Basic Cleaning Package"
                          className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#111827] mb-1.5">Price (PKR) *</label>
                        <input
                          data-testid="input-package-price"
                          type="number"
                          required
                          min="1"
                          value={packageForm.price}
                          onChange={e => setPackageForm(f => ({ ...f, price: e.target.value }))}
                          placeholder="5000"
                          className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#111827] mb-1.5">Description *</label>
                      <textarea
                        data-testid="textarea-package-description"
                        required
                        value={packageForm.description}
                        onChange={e => setPackageForm(f => ({ ...f, description: e.target.value }))}
                        rows={3}
                        placeholder="Describe what's included in this package..."
                        className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] resize-none bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={createPackage.isPending}
                      data-testid="button-create-package"
                      className="w-full py-3 bg-[#111827] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {createPackage.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                      {createPackage.isPending ? "Creating..." : "Add Package"}
                    </button>
                  </form>

                  {packagesLoading ? (
                    <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
                  ) : packages.length === 0 ? (
                    <div className="text-center py-8">
                      <Shield className="w-10 h-10 text-[#D1D5DB] mx-auto mb-2" />
                      <p className="text-[#6B7280] font-medium">No packages yet. Create your first package above.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {packages.map((pkg: any) => (
                        <div key={pkg.id} data-testid={`package-${pkg.id}`} className="flex items-start justify-between gap-4 p-4 bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl flex-wrap">
                          <div className="flex-1">
                            <div className="font-bold text-[#111827] text-sm">{pkg.title}</div>
                            <div className="font-black text-[#FF6A00] text-base mt-0.5">{formatPKR(pkg.price)}</div>
                            <p className="text-xs text-[#6B7280] mt-1">{pkg.description}</p>
                          </div>
                          <button
                            onClick={() => deletePackage.mutate(pkg.id)}
                            disabled={deletePackage.isPending}
                            data-testid={`button-delete-package-${pkg.id}`}
                            className="px-3 py-1.5 bg-[#FEF2F2] text-[#EF4444] text-xs font-bold border-2 border-[#EF4444] rounded-lg hover:bg-[#EF4444] hover:text-white transition-all disabled:opacity-60 flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Availability tab (provider only) */}
            {activeTab === "availability" && user.role === "provider" && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <h2 className="font-display font-black text-[#111827] text-xl mb-5" data-testid="text-availability-title">Availability Settings</h2>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-[#111827] mb-3">Working Days</label>
                      <div className="flex gap-2 flex-wrap">
                        {DAYS_OF_WEEK.map(day => {
                          const isSelected = availabilityForm.availableDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              data-testid={`button-day-${day}`}
                              onClick={() => {
                                setAvailabilityForm(f => ({
                                  ...f,
                                  availableDays: isSelected
                                    ? f.availableDays.filter(d => d !== day)
                                    : [...f.availableDays, day],
                                }));
                              }}
                              className={`px-4 py-2.5 border-2 rounded-xl font-bold text-sm transition-all ${isSelected ? "bg-[#FF6A00] text-white border-[#111827]" : "bg-white text-[#6B7280] border-[#E5E7EB] hover:border-[#111827]"}`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#111827] mb-1.5">Start Time</label>
                        <input
                          type="time"
                          data-testid="input-time-start"
                          value={availabilityForm.availableTimeStart}
                          onChange={e => setAvailabilityForm(f => ({ ...f, availableTimeStart: e.target.value }))}
                          className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#111827] mb-1.5">End Time</label>
                        <input
                          type="time"
                          data-testid="input-time-end"
                          value={availabilityForm.availableTimeEnd}
                          onChange={e => setAvailabilityForm(f => ({ ...f, availableTimeEnd: e.target.value }))}
                          className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-xl">
                      <div>
                        <div className="font-bold text-[#111827] text-sm flex items-center gap-2">
                          <Zap className="w-4 h-4 text-[#22C55E]" />
                          Available Now
                        </div>
                        <p className="text-xs text-[#6B7280] mt-0.5">Show customers you're ready to work right now</p>
                      </div>
                      <Switch
                        data-testid="switch-available-now"
                        checked={availabilityForm.availableNow}
                        onCheckedChange={(checked) => setAvailabilityForm(f => ({ ...f, availableNow: checked }))}
                      />
                    </div>

                    <button
                      onClick={() => saveAvailability.mutate(availabilityForm)}
                      disabled={saveAvailability.isPending}
                      data-testid="button-save-availability"
                      className="w-full py-3 bg-[#111827] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {saveAvailability.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {saveAvailability.isPending ? "Saving..." : "Save Availability"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Leaderboard tab (both roles) */}
            {activeTab === "leaderboard" && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-[#111827] rounded-[20px] p-6 shadow-skill">
                  <h2 className="font-display font-black text-[#111827] text-xl mb-5" data-testid="text-leaderboard-title">Monthly Leaderboard</h2>

                  <div className="mb-6">
                    <label className="block text-sm font-bold text-[#111827] mb-1.5">Select City</label>
                    <select
                      data-testid="select-leaderboard-city"
                      value={leaderboardCity}
                      onChange={e => setLeaderboardCity(e.target.value)}
                      className="w-full max-w-xs px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] focus:outline-none focus:border-[#FF6A00] bg-white"
                    >
                      {LEADERBOARD_CITIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>

                  {leaderboardLoading ? (
                    <div className="flex justify-center py-10"><div className="w-10 h-10 border-4 border-[#FF6A00] border-t-transparent rounded-full animate-spin" /></div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-8">
                      <Trophy className="w-10 h-10 text-[#D1D5DB] mx-auto mb-2" />
                      <p className="text-[#6B7280] font-medium">No providers found in {leaderboardCity} yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {leaderboard.map((entry: any, idx: number) => {
                        const isCurrentUser = user.id === entry.providerId;
                        const medalColors = ["#FFD700", "#C0C0C0", "#CD7F32"];
                        const medal = idx < 3 ? medalColors[idx] : null;
                        return (
                          <div
                            key={entry.providerId}
                            data-testid={`leaderboard-entry-${entry.providerId}`}
                            className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${isCurrentUser ? "bg-[#FFF7ED] border-[#FF6A00]" : "bg-[#F9FAFB] border-[#E5E7EB]"}`}
                          >
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shrink-0" style={{ backgroundColor: medal || "#F3F4F6", color: medal ? "#111827" : "#6B7280" }}>
                              {idx < 3 ? <Trophy className="w-5 h-5" /> : idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-[#111827] text-sm truncate">
                                {entry.name}
                                {isCurrentUser && <span className="ml-2 text-[#FF6A00] text-xs">(You)</span>}
                              </div>
                              <div className="text-xs text-[#6B7280] mt-0.5">{entry.city}</div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-black text-[#111827] text-sm">{entry.completedJobs} jobs</div>
                              <div className="flex items-center gap-1 text-xs text-[#6B7280] justify-end">
                                <Star className="w-3 h-3 fill-[#FF6A00] text-[#FF6A00]" />
                                {entry.rating?.toFixed(1) || "0.0"}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Proof Submission Modal */}
      <Dialog open={!!selectedBookingForProof} onOpenChange={(open) => !open && setSelectedBookingForProof(null)}>
        <DialogContent className="sm:max-w-[500px] border-2 border-[#111827] rounded-[24px] p-0 overflow-hidden">
          <div className="bg-[#111827] px-6 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6A00] flex items-center justify-center">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-white font-display font-black text-xl">Job Completion Proof</DialogTitle>
              <DialogDescription className="text-white/60 text-xs">Upload before/after photos and completion video before marking complete.</DialogDescription>
            </div>
          </div>
          
          <div className="p-6 space-y-5">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="beforePhoto" className="text-sm font-bold text-[#111827]">Before Photo URL (Required)</Label>
                <div className="relative">
                  <Input 
                    id="beforePhoto" 
                    placeholder="https://example.com/before.jpg" 
                    value={proofForm.beforePhotoUrl}
                    onChange={(e) => setProofForm(prev => ({ ...prev, beforePhotoUrl: e.target.value }))}
                    className="border-2 border-[#111827] rounded-xl pl-10 focus:ring-[#FF6A00] focus:border-[#FF6A00]"
                  />
                  <Image className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="afterPhoto" className="text-sm font-bold text-[#111827]">After Photo URL (Required)</Label>
                <div className="relative">
                  <Input 
                    id="afterPhoto" 
                    placeholder="https://example.com/after.jpg" 
                    value={proofForm.afterPhotoUrl}
                    onChange={(e) => setProofForm(prev => ({ ...prev, afterPhotoUrl: e.target.value }))}
                    className="border-2 border-[#111827] rounded-xl pl-10 focus:ring-[#FF6A00] focus:border-[#FF6A00]"
                  />
                  <Image className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="videoUrl" className="text-sm font-bold text-[#111827]">Completion Video URL (Required)</Label>
                <div className="relative">
                  <Input 
                    id="videoUrl" 
                    placeholder="https://example.com/video.mp4" 
                    value={proofForm.videoUrl}
                    onChange={(e) => setProofForm(prev => ({ ...prev, videoUrl: e.target.value }))}
                    className="border-2 border-[#111827] rounded-xl pl-10 focus:ring-[#FF6A00] focus:border-[#FF6A00]"
                    data-testid="input-proof-video"
                  />
                  <Camera className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
                <p className="text-xs text-[#6B7280]">Upload a short video showing the completed work</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-bold text-[#111827]">Short Description</Label>
                <Textarea 
                  id="description" 
                  placeholder="Describe the work done..." 
                  value={proofForm.description}
                  onChange={(e) => setProofForm(prev => ({ ...prev, description: e.target.value }))}
                  className="border-2 border-[#111827] rounded-xl min-h-[100px] focus:ring-[#FF6A00] focus:border-[#FF6A00] resize-none"
                  data-testid="textarea-proof-description"
                />
              </div>
            </div>

            <Button 
              onClick={() => submitProof.mutate({ id: selectedBookingForProof?.id, data: { ...proofForm, videoUrl: proofForm.videoUrl } })}
              disabled={submitProof.isPending || !proofForm.beforePhotoUrl || !proofForm.afterPhotoUrl || !proofForm.videoUrl}
              className="w-full py-6 bg-[#FF6A00] hover:bg-[#FF6A00]/90 text-white font-black text-base border-2 border-[#111827] rounded-xl shadow-[0_4px_0_#111827] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-2"
            >
              {submitProof.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
              Submit Proof & Complete Job
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Proof Modal */}
      <Dialog open={!!viewingProof} onOpenChange={(open) => !open && setViewingProof(null)}>
        <DialogContent className="sm:max-w-[600px] border-2 border-[#111827] rounded-[24px] p-0 overflow-hidden">
          <div className="bg-[#22C55E] px-6 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
              <FileCheck className="w-5 h-5 text-[#22C55E]" />
            </div>
            <div>
              <DialogTitle className="text-white font-display font-black text-xl">Job Completion Proof</DialogTitle>
              <DialogDescription className="text-white/80 text-xs text-balance">Verified photos for booking #{viewingProof?.bookingId?.slice(0, 8)}</DialogDescription>
            </div>
          </div>
          
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-black text-[#6B7280] uppercase tracking-wider">Before</p>
                <div className="aspect-square rounded-2xl border-2 border-[#111827] overflow-hidden bg-[#F3F4F6]">
                  {viewingProof?.beforePhotoUrl ? (
                    <img src={viewingProof.beforePhotoUrl} alt="Before" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">No photo</div>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-black text-[#6B7280] uppercase tracking-wider">After</p>
                <div className="aspect-square rounded-2xl border-2 border-[#111827] overflow-hidden bg-[#F3F4F6]">
                  {viewingProof?.afterPhotoUrl ? (
                    <img src={viewingProof.afterPhotoUrl} alt="After" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">No photo</div>
                  )}
                </div>
              </div>
            </div>

            {viewingProof?.videoUrl && (
              <div className="space-y-2">
                <p className="text-xs font-black text-[#6B7280] uppercase tracking-wider">Completion Video</p>
                <div className="rounded-2xl border-2 border-[#111827] overflow-hidden bg-[#F3F4F6]">
                  <video controls className="w-full max-h-[300px]" data-testid="video-proof">
                    <source src={viewingProof.videoUrl} />
                    <a href={viewingProof.videoUrl} target="_blank" rel="noopener noreferrer" className="block p-4 text-center text-[#FF6A00] font-bold underline">
                      Open Video
                    </a>
                  </video>
                </div>
              </div>
            )}

            <div className="bg-[#F9FAFB] border-2 border-[#E5E7EB] rounded-2xl p-4">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#9CA3AF]">
                <span>COMPLETED ON</span>
                <span>{viewingProof?.createdAt ? new Date(viewingProof.createdAt).toLocaleDateString() : "N/A"}</span>
              </div>
            </div>

            <Button 
              onClick={() => setViewingProof(null)}
              className="w-full py-4 bg-white hover:bg-[#F9FAFB] text-[#111827] font-black border-2 border-[#111827] rounded-xl shadow-[0_3px_0_#111827] active:shadow-none active:translate-y-[2px] transition-all"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {trackingBooking && (
        <Suspense fallback={null}>
          <LiveTracker
            providerId={trackingBooking.providerId}
            providerName={trackingBooking.provider?.fullName || "Provider"}
            bookingAddress={trackingBooking.address || ""}
            onClose={() => setTrackingBooking(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
