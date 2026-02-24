import { useAuth } from "@/App";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Wrench, TrendingUp, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Navigation } from "@/components/Navigation";

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  verified: boolean;
  createdAt: string;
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
  const { data: users = [], isLoading } = useQuery<AdminUser[]>({ queryKey: ["/api/admin/users"] });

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

          {isLoading ? (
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
      </div>
    </div>
  );
}
