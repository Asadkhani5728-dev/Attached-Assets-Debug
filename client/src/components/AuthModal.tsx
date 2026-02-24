import { useState, useRef, type FormEvent, type KeyboardEvent } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/App";
import { apiRequest } from "@/lib/queryClient";
import { useLanguage } from "@/lib/language";
import { Wrench, Loader2, Eye, EyeOff, UserPlus, Mail, CheckCircle, RefreshCw } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup";
}

type Step = "form" | "verify" | "done";

export function AuthModal({ isOpen, onClose, initialMode = "login" }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [noAccountEmail, setNoAccountEmail] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "customer" as "customer" | "provider" });
  const [codeDigits, setCodeDigits] = useState(["", "", "", "", "", ""]);
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { setUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const reset = (keepEmail = false) => {
    setStep("form");
    setNoAccountEmail(null);
    setCodeDigits(["", "", "", "", "", ""]);
    setForm(prev => ({ fullName: "", email: keepEmail ? prev.email : "", password: "", role: "customer" }));
  };

  const switchMode = (m: "login" | "signup", keepEmail = false) => {
    setMode(m);
    reset(keepEmail);
  };

  function tryParseError(err: any): { message?: string; code?: string } | null {
    try {
      const msg: string = err?.message ?? "";
      const jsonStart = msg.indexOf("{");
      if (jsonStart !== -1) return JSON.parse(msg.slice(jsonStart));
    } catch {}
    return null;
  }

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNoAccountEmail(null);
    try {
      const res = await apiRequest("POST", "/api/auth/login", { email: form.email, password: form.password });
      const user = await res.json();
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
    } finally {
      setLoading(false);
    }
  };

  // ── Send verification code ─────────────────────────────────────────────────
  const handleSendCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/send-verification", {
        email: form.email,
        fullName: form.fullName,
        role: form.role,
        password: form.password,
      });
      await res.json();
      setStep("verify");
      setCodeDigits(["", "", "", "", "", ""]);
      setTimeout(() => codeRefs.current[0]?.focus(), 100);
      toast({ title: "Code sent!", description: `Check ${form.email} for your 6-digit code.` });
    } catch (err: any) {
      const body = tryParseError(err);
      if (body?.code === "EMAIL_EXISTS") {
        toast({ title: "Email already registered", description: "Please sign in instead.", variant: "destructive" });
        switchMode("login", true);
      } else {
        toast({ title: "Failed to send code", description: body?.message || "Please try again.", variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Resend code ────────────────────────────────────────────────────────────
  const handleResend = async () => {
    setResending(true);
    try {
      const res = await apiRequest("POST", "/api/auth/send-verification", {
        email: form.email,
        fullName: form.fullName,
        role: form.role,
        password: form.password,
      });
      await res.json();
      setCodeDigits(["", "", "", "", "", ""]);
      setTimeout(() => codeRefs.current[0]?.focus(), 100);
      toast({ title: "Code resent!", description: "A new code has been sent to your inbox." });
    } catch (err: any) {
      toast({ title: "Failed to resend", description: "Please try again.", variant: "destructive" });
    } finally {
      setResending(false);
    }
  };

  // ── Verify code ───────────────────────────────────────────────────────────
  const handleVerify = async (digits = codeDigits) => {
    const code = digits.join("");
    if (code.length < 6) return;
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/verify-email", { email: form.email, code });
      const user = await res.json();
      setUser(user);
      setStep("done");
      setTimeout(() => {
        toast({ title: "Account created! 🎉", description: "Welcome to SkillServ." });
        onClose();
        if (user.role === "provider") {
          window.location.href = "/provider-registration";
        }
        reset();
      }, 1400);
    } catch (err: any) {
      const body = tryParseError(err);
      const msg = body?.message || "Verification failed. Please try again.";
      if (body?.code === "EXPIRED") {
        toast({ title: "Code expired", description: "Request a new code below.", variant: "destructive" });
        setStep("form");
      } else {
        toast({ title: "Wrong code", description: msg, variant: "destructive" });
        setCodeDigits(["", "", "", "", "", ""]);
        setTimeout(() => codeRefs.current[0]?.focus(), 50);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...codeDigits];
    if (value.length > 1) {
      // Handle paste
      const pasted = value.replace(/\D/g, "").slice(0, 6);
      const filled = [...pasted.split(""), ...Array(6).fill("")].slice(0, 6);
      setCodeDigits(filled);
      const nextEmpty = filled.findIndex((d, i) => i >= pasted.length - 1) + 1;
      const focusIdx = Math.min(nextEmpty, 5);
      setTimeout(() => codeRefs.current[focusIdx]?.focus(), 0);
      if (pasted.length === 6) handleVerify(filled);
      return;
    }
    newDigits[index] = value;
    setCodeDigits(newDigits);
    if (value && index < 5) {
      setTimeout(() => codeRefs.current[index + 1]?.focus(), 0);
    }
    if (newDigits.every(d => d !== "")) handleVerify(newDigits);
  };

  const handleDigitKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !codeDigits[index] && index > 0) {
      setTimeout(() => codeRefs.current[index - 1]?.focus(), 0);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) { onClose(); reset(); } }}>
      <DialogContent className="p-0 border-none bg-transparent shadow-none max-w-[420px]">
        <div className="bg-white border-2 border-[#111827] rounded-[28px] overflow-hidden shadow-[0_8px_0_#111827]">

          {/* Header */}
          <div className="bg-[#F6F7C4] px-8 pt-8 pb-6 border-b-2 border-[#111827]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#FF6A00] rounded-xl border-2 border-[#111827] flex items-center justify-center shadow-[0_3px_0_#111827]">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-black text-xl text-[#111827]">SkillServ</span>
            </div>
            <h2 className="font-display font-black text-2xl text-[#111827]">
              {mode === "login" ? t.auth.signIn : step === "verify" ? t.auth.enterCode : step === "done" ? "All set!" : t.auth.createAccount}
            </h2>
            <p className="text-[#6B7280] text-sm mt-1">
              {mode === "login"
                ? t.auth.signIn
                : step === "verify"
                ? `${t.auth.codeSentTo} ${form.email}`
                : step === "done"
                ? "Your account has been verified"
                : "Join thousands of happy customers"}
            </p>
          </div>

          {/* ── Done state ── */}
          {step === "done" && (
            <div className="px-8 py-10 flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-[#F0FDF4] border-2 border-[#22C55E] rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-[#22C55E]" />
              </div>
              <p className="text-[#111827] font-bold text-lg">Email verified!</p>
              <p className="text-[#6B7280] text-sm text-center">Your account is ready. Signing you in…</p>
              <Loader2 className="w-5 h-5 animate-spin text-[#FF6A00]" />
            </div>
          )}

          {/* ── Verify code step ── */}
          {step === "verify" && mode === "signup" && (
            <div className="px-8 py-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-[#111827] mb-3 text-center">Enter your 6-digit code</label>
                <div className="flex gap-2 justify-center">
                  {codeDigits.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => { codeRefs.current[i] = el; }}
                      data-testid={`input-code-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={e => handleDigitChange(i, e.target.value)}
                      onKeyDown={e => handleDigitKeyDown(i, e)}
                      className={`w-11 h-13 text-center text-xl font-black border-2 rounded-xl transition-all focus:outline-none ${
                        digit ? "border-[#FF6A00] bg-[#FFF7F0]" : "border-[#111827] bg-white"
                      } focus:border-[#FF6A00]`}
                      style={{ height: "52px" }}
                    />
                  ))}
                </div>
              </div>

              {loading && (
                <div className="flex items-center justify-center gap-2 text-sm text-[#6B7280]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying…
                </div>
              )}

              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full flex items-center justify-center gap-2 text-sm text-[#FF6A00] font-semibold py-2 hover:underline disabled:opacity-60"
              >
                {resending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                {t.auth.resendCode}
              </button>

              <button
                type="button"
                onClick={() => setStep("form")}
                className="w-full text-sm text-[#6B7280] hover:text-[#111827] transition-colors"
              >
                ← Change email or details
              </button>
            </div>
          )}

          {/* ── Login / Signup form ── */}
          {step === "form" && (
            <form onSubmit={mode === "login" ? handleLogin : handleSendCode} className="px-8 py-6 space-y-4">

              {mode === "signup" && (
                <div>
                  <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.auth.fullName}</label>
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
                <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.auth.emailAddress}</label>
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
                <label className="block text-sm font-semibold text-[#111827] mb-1.5">{t.auth.password}</label>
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
                  <label className="block text-sm font-semibold text-[#111827] mb-2">I want to…</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[{ value: "customer", label: "Book services", emoji: "🛋️" }, { value: "provider", label: "Offer services", emoji: "🔧" }].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        data-testid={`role-${opt.value}`}
                        onClick={() => setForm(f => ({ ...f, role: opt.value as "customer" | "provider" }))}
                        className={`py-3 px-4 border-2 rounded-xl text-sm font-semibold transition-all ${form.role === opt.value ? "border-[#FF6A00] bg-[#FF6A00] text-white shadow-[0_3px_0_#cc5500]" : "border-[#111827] text-[#111827] bg-white"}`}
                      >
                        {opt.emoji} {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* No-account banner (login mode) */}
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
                  {mode === "login" ? t.auth.signIn : (
                    <>
                      <Mail className="w-4 h-4" />
                      {t.auth.sendVerification}
                    </>
                  )}
                </button>
              )}

              {mode === "signup" && (
                <p className="text-center text-xs text-[#9CA3AF]">
                  We'll email you a verification code to confirm your address.
                </p>
              )}

              <p className="text-center text-sm text-[#6B7280]">
                {mode === "login" ? t.auth.noAccount : t.auth.haveAccount}{" "}
                <button
                  type="button"
                  onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                  className="text-[#FF6A00] font-semibold"
                >
                  {mode === "login" ? t.auth.signUpFree : t.auth.signIn}
                </button>
              </p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
