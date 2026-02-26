import { useAuth } from "@/App";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Wrench, TrendingUp, ChevronDown, CheckCircle, XCircle, DollarSign, FileText, Eye, ZoomIn, Crown } from "lucide-react";
import { useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  verified: boolean;
  createdAt: string;
  isFeatured?: boolean;
}

interface PendingProvider extends AdminUser {
  meta: {
    verificationStatus: string;
    documentUrl: string | null;
    selfieUrl: string | null;
  } | null;
}

interface CommissionBooking {
  id: string;
  serviceId: string;
  customerId: string;
  providerId: string;
  totalPrice: number;
  commissionAmount: number;
  commissionStatus: string;
  customerName: string;
  providerName: string;
  scheduledDate: string;
}

interface AdminStats {
  totalUsers: number;
  totalProviders: number;
  totalCustomers: number;
  totalServices: number;
}

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-red-100 text-red-700 border-red-200",
  provider: "bg-blue-100 text-blue-700 border-blue-200",
  customer: "bg-green-100 text-green-700 border-green-200",
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Shield className="w-16 h-16 text-[#FF6A00] mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-[#111827] mb-2">Access Denied</h1>
            <p className="text-[#6B7280]">You do not have admin privileges.</p>
          </div>
        </div>
      </div>
    );
  }

  const { data: stats } = useQuery<AdminStats>({ queryKey: ["/api/admin/stats"] });
  const { data: users = [], isLoading: usersLoading } = useQuery<AdminUser[]>({ queryKey: ["/api/admin/users"] });
  const { data: pendingProviders = [], isLoading: pendingLoading } = useQuery<PendingProvider[]>({ queryKey: ["/api/admin/pending-providers"] });
  const { data: commissions = [], isLoading: commissionsLoading } = useQuery<CommissionBooking[]>({ queryKey: ["/api/admin/commissions"] });
  const { data: promotions = [], isLoading: promotionsLoading } = useQuery<any[]>({ queryKey: ["/api/admin/promotions"] });
  const { data: pendingServices = [], isLoading: pendingServicesLoading } = useQuery<any[]>({ queryKey: ["/api/admin/pending-services"] });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      apiRequest("PATCH", `/api/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/users"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Role updated successfully" });
    },
    onError: () => toast({ title: "Failed to update role", variant: "destructive" }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/providers/${id}/approve`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/pending-providers"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Provider approved" });
    },
    onError: (e: any) => toast({ title: "Approval failed", description: e.message, variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/providers/${id}/reject`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/pending-providers"] });
      toast({ title: "Provider rejected" });
    },
    onError: (e: any) => toast({ title: "Rejection failed", description: e.message, variant: "destructive" }),
  });

  const commissionMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/commissions/${id}/mark-paid`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/commissions"] });
      toast({ title: "Commission marked as paid" });
    },
    onError: (e: any) => toast({ title: "Failed to update commission", description: e.message, variant: "destructive" }),
  });

  const approveServiceMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/services/${id}/approve`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/pending-services"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Service listing approved and now visible to customers" });
    },
    onError: (e: any) => toast({ title: "Failed to approve service", description: e.message, variant: "destructive" }),
  });

  const rejectServiceMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/services/${id}/reject`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/pending-services"] });
      toast({ title: "Service listing rejected" });
    },
    onError: (e: any) => toast({ title: "Failed to reject service", description: e.message, variant: "destructive" }),
  });

  const activatePromoMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/promotions/${id}/activate`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/promotions"] });
      toast({ title: "Promotion activated! Provider's services are now promoted." });
    },
    onError: (e: any) => toast({ title: "Failed to activate promotion", description: e.message, variant: "destructive" }),
  });

  const rejectPromoMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/promotions/${id}/reject`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/promotions"] });
      toast({ title: "Promotion request rejected" });
    },
    onError: (e: any) => toast({ title: "Failed to reject promotion", description: e.message, variant: "destructive" }),
  });

  const featureMutation = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/admin/providers/${id}/feature`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Featured status toggled" });
    },
    onError: (e: any) => toast({ title: "Failed to toggle featured status", description: e.message, variant: "destructive" }),
  });

  const filtered = users.filter(u =>
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers ?? "—", icon: Users, color: "bg-[#EAF7FF]" },
    { label: "Providers", value: stats?.totalProviders ?? "—", icon: Wrench, color: "bg-[#F6F7C4]" },
    { label: "Customers", value: stats?.totalCustomers ?? "—", icon: TrendingUp, color: "bg-[#FFF0E6]" },
    { label: "Services Listed", value: stats?.totalServices ?? "—", icon: Shield, color: "bg-[#F0FFF4]" },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-[#FF6A00] rounded-xl flex items-center justify-center border-2 border-[#111827] shadow-[0_3px_0_#111827]">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#111827]">Admin Dashboard</h1>
            <p className="text-sm text-[#6B7280]">Manage users and platform data</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {statCards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`${color} rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] p-5`}>
              <Icon className="w-6 h-6 text-[#111827] mb-2" />
              <p className="text-3xl font-extrabold text-[#111827]">{value}</p>
              <p className="text-sm font-medium text-[#6B7280] mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-white border-2 border-[#111827] p-1 h-auto gap-1">
            <TabsTrigger value="users" className="data-[state=active]:bg-[#FF6A00] data-[state=active]:text-white font-bold px-4 py-2 rounded-lg">
              All Users
            </TabsTrigger>
            <TabsTrigger value="pending" className="data-[state=active]:bg-[#FF6A00] data-[state=active]:text-white font-bold px-4 py-2 rounded-lg">
              Pending Providers
            </TabsTrigger>
            <TabsTrigger value="commissions" className="data-[state=active]:bg-[#FF6A00] data-[state=active]:text-white font-bold px-4 py-2 rounded-lg">
              Commissions
            </TabsTrigger>
            <TabsTrigger value="services" className="data-[state=active]:bg-[#FF6A00] data-[state=active]:text-white font-bold px-4 py-2 rounded-lg">
              Service Listings {pendingServices.length > 0 && <span className="ml-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{pendingServices.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="promotions" className="data-[state=active]:bg-[#FF6A00] data-[state=active]:text-white font-bold px-4 py-2 rounded-lg">
              Promotions {promotions.filter((p: any) => p.status === "pending_payment").length > 0 && <span className="ml-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{promotions.filter((p: any) => p.status === "pending_payment").length}</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <div className="bg-white rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#111827]">
                <h2 className="text-lg font-bold text-[#111827]">All Users</h2>
                <input
                  data-testid="input-admin-search"
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search users..."
                  className="px-3 py-1.5 border-2 border-[#111827] rounded-xl text-sm focus:outline-none focus:border-[#FF6A00] transition-colors"
                />
              </div>

              {usersLoading ? (
                <div className="p-10 text-center text-[#6B7280]">Loading users...</div>
              ) : filtered.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280]">No users found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Name</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Email</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Role</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Featured</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Change Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {filtered.map((u) => (
                        <tr key={u.id} data-testid={`row-user-${u.id}`} className="hover:bg-[#F9FAFB] transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#FF6A00] flex items-center justify-center text-white text-sm font-bold border border-[#111827]">
                                {u.fullName.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-[#111827] text-sm">{u.fullName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">{u.email}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold border ${ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-700 border-gray-200"}`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${u.verified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                              {u.verified ? "Active" : "Pending"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {u.role === "provider" ? (
                              <div className="flex items-center gap-2">
                                {u.isFeatured && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#DBEAFE] text-[#1E40AF] border border-[#93C5FD]" data-testid={`badge-featured-${u.id}`}>
                                    <Crown className="w-3 h-3" />
                                    Featured
                                  </span>
                                )}
                                <Button
                                  size="sm"
                                  variant={u.isFeatured ? "outline" : "default"}
                                  onClick={() => featureMutation.mutate(u.id)}
                                  disabled={featureMutation.isPending}
                                  className={u.isFeatured ? "border-2 border-[#111827] text-xs" : "bg-[#3B82F6] text-white text-xs"}
                                  data-testid={`button-feature-${u.id}`}
                                >
                                  <Crown className="w-3.5 h-3.5 mr-1" />
                                  {u.isFeatured ? "Unfeature" : "Feature"}
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#9CA3AF]">N/A</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="relative inline-block">
                              <select
                                data-testid={`select-role-${u.id}`}
                                value={u.role}
                                onChange={e => roleMutation.mutate({ id: u.id, role: e.target.value })}
                                disabled={roleMutation.isPending}
                                className="appearance-none pl-3 pr-8 py-1.5 border-2 border-[#111827] rounded-xl text-sm font-medium focus:outline-none focus:border-[#FF6A00] transition-colors bg-white cursor-pointer disabled:opacity-60"
                              >
                                <option value="customer">Customer</option>
                                <option value="provider">Provider</option>
                                <option value="admin">Admin</option>
                              </select>
                              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6B7280] pointer-events-none" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="pending">
            <div className="bg-white rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] overflow-hidden">
              <div className="px-6 py-4 border-b-2 border-[#111827]">
                <h2 className="text-lg font-bold text-[#111827]">Pending Approvals</h2>
              </div>
              {pendingLoading ? (
                <div className="p-10 text-center text-[#6B7280]">Loading...</div>
              ) : pendingProviders.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280]">No pending approvals.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Provider</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Documents</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                        <th className="text-right px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {pendingProviders.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F9FAFB] transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-[#111827]">{p.fullName}</span>
                              <span className="text-xs text-[#6B7280]">{p.email}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-3">
                              {p.meta?.documentUrl ? (
                                <div className="relative group cursor-pointer" onClick={() => setPreviewImage(p.meta!.documentUrl!)} data-testid={`preview-doc-${p.id}`}>
                                  <img src={p.meta.documentUrl} alt="ID Document" className="w-16 h-12 object-cover rounded-lg border-2 border-[#E5E7EB] group-hover:border-[#FF6A00] transition-colors" />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg flex items-center justify-center transition-all">
                                    <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                  <span className="block text-[10px] text-center font-bold text-[#6B7280] mt-0.5">ID Card</span>
                                </div>
                              ) : <span className="text-xs text-[#6B7280]">No ID</span>}
                              {p.meta?.selfieUrl ? (
                                <div className="relative group cursor-pointer" onClick={() => setPreviewImage(p.meta!.selfieUrl!)} data-testid={`preview-selfie-${p.id}`}>
                                  <img src={p.meta.selfieUrl} alt="Selfie" className="w-16 h-12 object-cover rounded-lg border-2 border-[#E5E7EB] group-hover:border-[#FF6A00] transition-colors" />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg flex items-center justify-center transition-all">
                                    <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                  <span className="block text-[10px] text-center font-bold text-[#6B7280] mt-0.5">Selfie</span>
                                </div>
                              ) : <span className="text-xs text-[#6B7280]">No Selfie</span>}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">
                              {p.meta?.verificationStatus || "Pending"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => approveMutation.mutate(p.id)}
                                disabled={approveMutation.isPending}
                                className="border-2 border-[#111827] hover:bg-green-50 hover:text-green-700 h-8"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => rejectMutation.mutate(p.id)}
                                disabled={rejectMutation.isPending}
                                className="border-2 border-[#111827] hover:bg-red-50 hover:text-red-700 h-8"
                              >
                                <XCircle className="w-4 h-4 mr-1" /> Reject
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="commissions">
            <div className="bg-white rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] overflow-hidden">
              <div className="px-6 py-4 border-b-2 border-[#111827]">
                <h2 className="text-lg font-bold text-[#111827]">Commission Tracking (Cash)</h2>
              </div>
              {commissionsLoading ? (
                <div className="p-10 text-center text-[#6B7280]">Loading...</div>
              ) : commissions.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280]">No cash commissions found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Provider</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Amount</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Commission</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                        <th className="text-right px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {commissions.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F9FAFB] transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-[#111827]">{c.providerName}</span>
                              <span className="text-xs text-[#6B7280]">Customer: {c.customerName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-[#111827]">
                            PKR {c.totalPrice.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-[#FF6A00]">
                            PKR {c.commissionAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${c.commissionStatus === "paid" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                              {c.commissionStatus === "paid" ? "Paid" : "Unpaid"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {c.commissionStatus !== "paid" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => commissionMutation.mutate(c.id)}
                                disabled={commissionMutation.isPending}
                                className="border-2 border-[#111827] hover:bg-[#FF6A00] hover:text-white h-8"
                              >
                                <DollarSign className="w-4 h-4 mr-1" /> Mark Paid
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="services">
            <div className="bg-white rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] overflow-hidden">
              <div className="px-6 py-4 border-b-2 border-[#111827]">
                <h2 className="text-lg font-bold text-[#111827]">Pending Service Listings</h2>
                <p className="text-sm text-[#6B7280]">Review and approve new service listings from verified providers</p>
              </div>

              {pendingServicesLoading ? (
                <div className="p-10 text-center text-[#6B7280]">Loading pending services...</div>
              ) : pendingServices.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280]">No pending service listings.</div>
              ) : (
                <div className="divide-y divide-[#E5E7EB]">
                  {pendingServices.map((s: any) => (
                    <div key={s.id} className="p-5 hover:bg-[#F9FAFB] transition-colors" data-testid={`row-pending-service-${s.id}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {s.image && <img src={s.image} alt={s.title} className="w-16 h-12 object-cover rounded-lg border-2 border-[#E5E7EB]" />}
                            <div>
                              <h3 className="font-bold text-[#111827]">{s.title}</h3>
                              <p className="text-xs text-[#6B7280]">by {s.providerName} ({s.providerEmail})</p>
                            </div>
                          </div>
                          <p className="text-sm text-[#4B5563] mb-2 line-clamp-2">{s.description}</p>
                          <div className="flex flex-wrap gap-2 text-xs">
                            <span className="px-2 py-0.5 bg-[#F3F4F6] rounded-full font-medium capitalize">{s.category?.replace("-", " ")}</span>
                            <span className="px-2 py-0.5 bg-[#DBEAFE] text-[#1E40AF] rounded-full font-bold">PKR {s.price?.toLocaleString()}</span>
                            <span className="px-2 py-0.5 bg-[#F3F4F6] rounded-full">{s.location}</span>
                            <span className={`px-2 py-0.5 rounded-full font-medium ${s.verificationStatus === "approved" ? "bg-[#D1FAE5] text-[#065F46]" : "bg-[#FEF3C7] text-[#92400E]"}`}>
                              ID: {s.verificationStatus}
                            </span>
                          </div>
                          {(s.documentUrl || s.selfieUrl) && (
                            <div className="flex gap-3 mt-2">
                              {s.documentUrl && (
                                <div className="relative group cursor-pointer" onClick={() => setPreviewImage(s.documentUrl)}>
                                  <img src={s.documentUrl} alt="ID" className="w-14 h-10 object-cover rounded border-2 border-[#E5E7EB] group-hover:border-[#FF6A00] transition-colors" />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded flex items-center justify-center transition-all">
                                    <ZoomIn className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                  <span className="block text-[9px] text-center text-[#6B7280] mt-0.5">ID Doc</span>
                                </div>
                              )}
                              {s.selfieUrl && (
                                <div className="relative group cursor-pointer" onClick={() => setPreviewImage(s.selfieUrl)}>
                                  <img src={s.selfieUrl} alt="Selfie" className="w-14 h-10 object-cover rounded border-2 border-[#E5E7EB] group-hover:border-[#FF6A00] transition-colors" />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded flex items-center justify-center transition-all">
                                    <ZoomIn className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                  <span className="block text-[9px] text-center text-[#6B7280] mt-0.5">Selfie</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            onClick={() => approveServiceMutation.mutate(s.id)}
                            disabled={approveServiceMutation.isPending}
                            className="bg-[#22C55E] hover:bg-[#16A34A] text-white h-8"
                            data-testid={`button-approve-service-${s.id}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => rejectServiceMutation.mutate(s.id)}
                            disabled={rejectServiceMutation.isPending}
                            className="border-2 border-red-300 text-red-600 hover:bg-red-50 h-8"
                            data-testid={`button-reject-service-${s.id}`}
                          >
                            <XCircle className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="promotions">
            <div className="bg-white rounded-2xl border-2 border-[#111827] shadow-[0_4px_0_#111827] overflow-hidden">
              <div className="px-6 py-4 border-b-2 border-[#111827]">
                <h2 className="text-lg font-bold text-[#111827]">Promotion Requests</h2>
                <p className="text-sm text-[#6B7280]">Activate promotions only after verifying payment has been received</p>
              </div>

              {promotionsLoading ? (
                <div className="p-10 text-center text-[#6B7280]">Loading promotions...</div>
              ) : promotions.length === 0 ? (
                <div className="p-10 text-center text-[#6B7280]">No promotion requests yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Provider</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Plan</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Amount</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Date</th>
                        <th className="text-left px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                        <th className="text-right px-6 py-3 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {promotions.map((p: any) => (
                        <tr key={p.id} className="hover:bg-[#F9FAFB] transition-colors" data-testid={`row-promotion-${p.id}`}>
                          <td className="px-6 py-4">
                            <div className="font-bold text-sm text-[#111827]">{p.providerName}</div>
                            <div className="text-xs text-[#6B7280]">{p.providerEmail}</div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                              p.level === "premium" ? "bg-[#FEF3C7] text-[#92400E]" :
                              p.level === "featured" ? "bg-[#DBEAFE] text-[#1E40AF]" :
                              "bg-[#F3F4F6] text-[#374151]"
                            }`}>
                              {p.level}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold text-sm text-[#111827]">PKR {p.amountPaid?.toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-[#6B7280]">{new Date(p.createdAt).toLocaleDateString()}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              p.status === "active" ? "bg-[#D1FAE5] text-[#065F46]" :
                              p.status === "pending_payment" ? "bg-[#FEF3C7] text-[#92400E]" :
                              "bg-[#FEE2E2] text-[#991B1B]"
                            }`}>
                              {p.status === "pending_payment" ? "Awaiting Payment" : p.status === "active" ? "Active" : "Rejected"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {p.status === "pending_payment" && (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => activatePromoMutation.mutate(p.id)}
                                  disabled={activatePromoMutation.isPending}
                                  className="bg-[#22C55E] hover:bg-[#16A34A] text-white h-8"
                                  data-testid={`button-activate-promo-${p.id}`}
                                >
                                  <CheckCircle className="w-4 h-4 mr-1" /> Activate
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => rejectPromoMutation.mutate(p.id)}
                                  disabled={rejectPromoMutation.isPending}
                                  className="border-2 border-red-300 text-red-600 hover:bg-red-50 h-8"
                                  data-testid={`button-reject-promo-${p.id}`}
                                >
                                  <XCircle className="w-4 h-4 mr-1" /> Reject
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>      </div>

      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
          data-testid="image-preview-overlay"
        >
          <div className="relative max-w-3xl max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <img src={previewImage} alt="Document Preview" className="max-w-full max-h-[85vh] rounded-xl border-4 border-white shadow-2xl object-contain" />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 bg-white text-[#111827] rounded-full w-10 h-10 flex items-center justify-center shadow-lg hover:bg-red-50 transition-colors border-2 border-[#111827] font-bold text-lg"
              data-testid="button-close-preview"
            >
              X
            </button>
            <div className="mt-3 text-center">
              <a href={previewImage} target="_blank" rel="noopener noreferrer" className="text-white text-sm underline hover:text-[#FF6A00]">
                Open full size in new tab
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
