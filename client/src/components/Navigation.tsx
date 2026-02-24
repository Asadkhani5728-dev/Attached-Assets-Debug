import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Wrench, Menu, X, LayoutDashboard, LogOut, User, Search, Shield } from "lucide-react";
import { useAuth } from "@/App";
import { AuthModal } from "./AuthModal";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/lib/language";

interface NavigationProps {
  transparent?: boolean;
}

export function Navigation({ transparent = false }: NavigationProps) {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { language, setLanguage, t, isUrdu } = useLanguage();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const openAuth = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const bg = transparent && !scrolled ? "bg-transparent" : "bg-white/95 backdrop-blur-sm border-b-2 border-[#111827]";

  const toggleLanguage = () => setLanguage(language === "en" ? "ur" : "en");

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${bg}`} data-testid="navigation">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="flex items-center justify-between h-[72px]">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 bg-[#FF6A00] rounded-xl border-2 border-[#111827] flex items-center justify-center shadow-skill-sm group-hover:shadow-skill-hover group-hover:translate-y-[1px] transition-all duration-150">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-black text-xl text-[#111827]">SkillServ</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <Link href="/services" className="text-[#111827] font-medium hover:text-[#FF6A00] transition-colors">{t.nav.browseServices}</Link>
              {!user && (
                <button onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })} className="text-[#111827] font-medium hover:text-[#FF6A00] transition-colors">
                  {t.nav.howItWorks}
                </button>
              )}
            </div>

            <div className="hidden md:flex items-center gap-3">
              <button
                data-testid="button-language-toggle"
                onClick={toggleLanguage}
                className="flex items-center gap-1.5 px-3 py-2 border-2 border-[#111827] rounded-xl bg-white hover:bg-[#F6F7C4] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all duration-150 text-sm font-bold text-[#111827]"
                title={language === "en" ? "اردو میں پڑھیں" : "Read in English"}
              >
                <span className="text-base leading-none">{language === "en" ? "🇵🇰" : "🇬🇧"}</span>
                <span>{language === "en" ? "اردو" : "EN"}</span>
              </button>

              <Link href="/services">
                <button data-testid="button-search-nav" className="flex items-center gap-2 px-4 py-2 border-2 border-[#111827] rounded-xl bg-white hover:bg-[#F6F7C4] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all duration-150 text-sm font-semibold text-[#111827]">
                  <Search className="w-4 h-4" />
                  {t.nav.findAPro}
                </button>
              </Link>

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button data-testid="button-user-menu" className="flex items-center gap-2 px-4 py-2 border-2 border-[#111827] rounded-xl bg-[#FF6A00] hover:bg-[#e55f00] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all duration-150 text-sm font-bold text-white">
                      <User className="w-4 h-4" />
                      {(user.fullName || user.username || "Me").split(" ")[0]}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 border-2 border-[#111827] rounded-xl shadow-skill-sm">
                    <DropdownMenuItem onClick={() => navigate("/dashboard")} className="cursor-pointer font-medium">
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      {t.nav.dashboard}
                    </DropdownMenuItem>
                    {user?.role === "admin" && (
                      <DropdownMenuItem onClick={() => navigate("/admin")} className="cursor-pointer font-medium text-red-600">
                        <Shield className="w-4 h-4 mr-2" />
                        Admin Panel
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="cursor-pointer font-medium text-[#FF6A00]">
                      <LogOut className="w-4 h-4 mr-2" />
                      {t.nav.signout}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <button data-testid="button-login" onClick={() => openAuth("login")} className="px-4 py-2 border-2 border-[#111827] rounded-xl font-semibold text-sm text-[#111827] bg-white shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all duration-150">
                    {t.nav.login}
                  </button>
                  <button data-testid="button-signup" onClick={() => openAuth("signup")} className="px-4 py-2 border-2 border-[#111827] rounded-xl font-bold text-sm text-white bg-[#FF6A00] shadow-skill-sm hover:shadow-skill-hover hover:translate-y-[1px] transition-all duration-150">
                    {t.nav.signup}
                  </button>
                </>
              )}
            </div>

            <div className="md:hidden flex items-center gap-2">
              <button
                data-testid="button-language-toggle-mobile"
                onClick={toggleLanguage}
                className="flex items-center gap-1 px-2 py-1.5 border-2 border-[#111827] rounded-lg bg-white text-xs font-bold text-[#111827]"
              >
                <span>{language === "en" ? "🇵🇰" : "🇬🇧"}</span>
                <span>{language === "en" ? "اردو" : "EN"}</span>
              </button>
              <button className="p-2" onClick={() => setMobileOpen(o => !o)} data-testid="button-mobile-menu">
                {mobileOpen ? <X className="w-6 h-6 text-[#111827]" /> : <Menu className="w-6 h-6 text-[#111827]" />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-white border-t-2 border-[#111827] px-4 py-4 space-y-3">
            <Link href="/services" onClick={() => setMobileOpen(false)} className="block py-2 font-semibold text-[#111827]">{t.nav.browseServices}</Link>
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="block py-2 font-semibold text-[#111827]">{t.nav.dashboard}</Link>
                {user?.role === "admin" && (
                  <Link href="/admin" onClick={() => setMobileOpen(false)} className="block py-2 font-semibold text-red-600 flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Admin Panel
                  </Link>
                )}
                <button onClick={() => { logout(); setMobileOpen(false); }} className="block py-2 font-semibold text-[#FF6A00]">{t.nav.signout}</button>
              </>
            ) : (
              <div className="flex gap-3 pt-2">
                <button onClick={() => { openAuth("login"); setMobileOpen(false); }} className="flex-1 py-2.5 border-2 border-[#111827] rounded-xl font-semibold text-sm text-[#111827] shadow-skill-sm">{t.nav.login}</button>
                <button onClick={() => { openAuth("signup"); setMobileOpen(false); }} className="flex-1 py-2.5 border-2 border-[#111827] rounded-xl font-bold text-sm text-white bg-[#FF6A00] shadow-skill-sm">{t.nav.signup}</button>
              </div>
            )}
          </div>
        )}
      </nav>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </>
  );
}
