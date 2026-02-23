import { useState, type FormEvent } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/App";
import { apiRequest } from "@/lib/queryClient";
import { Wrench, Loader2, Eye, EyeOff, UserPlus } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup";
}

export function AuthModal({ isOpen, onClose, initialMode = "login" }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [noAccountEmail, setNoAccountEmail] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "customer" as "customer" | "provider", username: "" });
  const { setUser } = useAuth();
  const { toast } = useToast();

  const switchMode = (m: "login" | "signup", keepEmail = false) => {
    setMode(m);
    setNoAccountEmail(null);
    setForm(prev => ({
      fullName: "",
      email: keepEmail ? prev.email : "",
      password: "",
      role: "customer",
      username: "",
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNoAccountEmail(null);
    try {
      if (mode === "signup") {
        const username = form.email.split("@")[0].replace(/[^a-z0-9]/gi, "_").toLowerCase();
        const user = await apiRequest("POST", "/api/auth/register", { ...form, username, password: form.password });
        setUser(user);
        toast({ title: "Welcome to SkillServ!", description: "Your account has been created." });
        onClose();
      } else {
        try {
          const user = await apiRequest("POST", "/api/auth/login", { email: form.email, password: form.password });
          setUser(user);
          toast({ title: "Welcome back!", description: "You're now signed in." });
          onClose();
        } catch (err: any) {
          const body = tryParseError(err);
          if (body?.code === "EMAIL_NOT_FOUND") {
            setNoAccountEmail(form.email);
          } else {
            toast({ title: "Incorrect password", description: body?.message || "Please check your password and try again.", variant: "destructive" });
          }
        }
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  function tryParseError(err: any): { message?: string; code?: string } | null {
    try {
      const msg: string = err?.message ?? "";
      const jsonStart = msg.indexOf("{");
      if (jsonStart !== -1) return JSON.parse(msg.slice(jsonStart));
    } catch {}
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="p-0 border-none bg-transparent shadow-none max-w-[420px]">
        <div className="bg-white border-2 border-[#111827] rounded-[28px] overflow-hidden shadow-[0_8px_0_#111827]">
          <div className="bg-[#F6F7C4] px-8 pt-8 pb-6 border-b-2 border-[#111827]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#FF6A00] rounded-xl border-2 border-[#111827] flex items-center justify-center shadow-[0_3px_0_#111827]">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-black text-xl text-[#111827]">SkillServ</span>
            </div>
            <h2 className="font-display font-black text-2xl text-[#111827]">
              {mode === "login" ? "Welcome back" : "Create an account"}
            </h2>
            <p className="text-[#6B7280] text-sm mt-1">
              {mode === "login" ? "Sign in to your account" : "Join thousands of happy customers"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-sm font-semibold text-[#111827] mb-1.5">Full name</label>
                <input
                  data-testid="input-fullname"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                  placeholder="Jane Smith"
                  className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#111827] mb-1.5">Email address</label>
              <input
                data-testid="input-email"
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="jane@example.com"
                className="w-full px-4 py-2.5 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#111827] mb-1.5">Password</label>
              <div className="relative">
                <input
                  data-testid="input-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-2.5 pr-10 border-2 border-[#111827] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6A00] transition-colors"
                />
                <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === "signup" && (
              <div>
                <label className="block text-sm font-semibold text-[#111827] mb-2">I want to...</label>
                <div className="grid grid-cols-2 gap-3">
                  {[{ value: "customer", label: "Book services", emoji: "🛋️" }, { value: "provider", label: "Offer services", emoji: "🔧" }].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`role-${opt.value}`}
                      onClick={() => setForm(f => ({ ...f, role: opt.value as "customer" | "provider" }))}
                      className={`py-3 px-4 border-2 rounded-xl text-sm font-semibold transition-all ${form.role === opt.value ? "border-[#FF6A00] bg-[#FF6A00] text-white shadow-[0_3px_0_#cc5500]" : "border-[#111827] text-[#111827] bg-white"}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {noAccountEmail && (
              <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-4">
                <p className="text-sm font-semibold text-amber-800 mb-1">No account found</p>
                <p className="text-sm text-amber-700 mb-3">
                  There's no account for <span className="font-semibold">{noAccountEmail}</span>. Would you like to create one?
                </p>
                <button
                  type="button"
                  data-testid="button-switch-to-signup"
                  onClick={() => switchMode("signup", true)}
                  className="w-full py-2 bg-[#FF6A00] text-white text-sm font-bold border-2 border-[#111827] rounded-xl shadow-[0_3px_0_#111827] hover:shadow-[0_1px_0_#111827] hover:translate-y-[2px] transition-all flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Sign up with this email
                </button>
              </div>
            )}

            {!noAccountEmail && (
              <button
                type="submit"
                data-testid="button-submit-auth"
                disabled={loading}
                className="w-full py-3 bg-[#FF6A00] text-white font-bold border-2 border-[#111827] rounded-xl shadow-[0_4px_0_#111827] hover:shadow-[0_2px_0_#111827] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === "login" ? "Sign in" : "Create account"}
              </button>
            )}

            <p className="text-center text-sm text-[#6B7280]">
              {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                className="text-[#FF6A00] font-semibold"
              >
                {mode === "login" ? "Sign up" : "Sign in"}
              </button>
            </p>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
