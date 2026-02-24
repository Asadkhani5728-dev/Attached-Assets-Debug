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
  TrendingUp, Loader2, ArrowRight, Briefcase, X, Star, Image
} from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<"overview" | "bookings" | "services">("overview");
  const [showAddService, setShowAddService] = useState(false);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM);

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

  const createService = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/services", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", user.id, "services"] });
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      setShowAddService(false);
      setServiceForm(EMPTY_SERVICE_FORM);
      toast({ title: "Service listed! 🎉", description: "Your new service is now live on SkillServ." });
    },
    onError: (e: any) => toast({ title: "Failed to create service", description: e.message, variant: "destructive" }),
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
    ...(user.role === "provider" ? [{ id: "services", label: t.dashboard.myServices, icon: Package }] : []),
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
                        <h3 className="font-display font-black text-[#111827] text-lg">{t.dashboard.growBusiness}</h3>
                        <p className="text-[#6B7280] text-sm mt-1">{t.dashboard.addMoreServices}</p>
                      </div>
                      <button onClick={() => { setActiveTab("services"); setShowAddService(true); }} className="px-4 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all flex items-center gap-2 text-sm">
                        <Plus className="w-4 h-4" />
                        {t.dashboard.addService}
                      </button>
                    </div>
                  </div>
                )}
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
                            </div>
                            {b.notes && <p className="text-sm text-[#6B7280] mt-2 italic">"{b.notes}"</p>}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <StatusBadge status={b.status} />
                            {user.role === "provider" && b.status === "pending" && (
                              <div className="flex gap-2">
                                <button onClick={() => updateStatus.mutate({ id: b.id, status: "accepted" })} disabled={updateStatus.isPending} className="px-3 py-1.5 bg-[#22C55E] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60">{t.dashboard.accept}</button>
                                <button onClick={() => updateStatus.mutate({ id: b.id, status: "cancelled" })} disabled={updateStatus.isPending} className="px-3 py-1.5 bg-[#EF4444] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60">{t.dashboard.decline}</button>
                              </div>
                            )}
                            {user.role === "provider" && b.status === "accepted" && (
                              <button onClick={() => updateStatus.mutate({ id: b.id, status: "completed" })} disabled={updateStatus.isPending} className="px-3 py-1.5 bg-[#111827] text-white text-xs font-bold border-2 border-[#111827] rounded-lg shadow-skill-sm hover:shadow-skill-hover transition-all disabled:opacity-60">{t.dashboard.markComplete}</button>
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
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-black text-[#111827] text-xl">{t.dashboard.myServices}</h2>
                  <button onClick={() => setShowAddService(s => !s)} data-testid="button-add-service" className="flex items-center gap-2 px-4 py-2.5 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all text-sm">
                    {showAddService ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {showAddService ? t.serviceDetail.cancel : t.dashboard.addService}
                  </button>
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
                          <div className="absolute top-2 right-2">
                            <div className={`px-2 py-1 rounded-full text-xs font-bold border-2 border-[#111827] ${svc.available ? "bg-[#F0FDF4] text-[#22C55E]" : "bg-[#FEF2F2] text-[#EF4444]"}`}>
                              {svc.available ? "Active" : "Hidden"}
                            </div>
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
          </div>
        </div>
      </div>
    </div>
  );
}
