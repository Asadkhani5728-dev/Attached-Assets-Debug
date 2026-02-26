import { useState, type FormEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatPKR } from "@/lib/language";
import { Loader2, Shield, Trash2 } from "lucide-react";

export default function PackagesTab({ userId }: { userId: string }) {
  const { toast } = useToast();
  const [packageForm, setPackageForm] = useState({ title: "", price: "", description: "" });

  const { data: packages = [], isLoading: packagesLoading } = useQuery<any[]>({
    queryKey: ["/api/providers", userId, "packages"],
    queryFn: async () => {
      const res = await fetch(`/api/providers/${userId}/packages`);
      return res.json();
    },
  });

  const createPackage = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/providers/${userId}/packages`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", userId, "packages"] });
      setPackageForm({ title: "", price: "", description: "" });
      toast({ title: "Package created!" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deletePackage = useMutation({
    mutationFn: (pkgId: string) => apiRequest("DELETE", `/api/providers/${userId}/packages/${pkgId}`, undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers", userId, "packages"] });
      toast({ title: "Package deleted" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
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
  );
}
