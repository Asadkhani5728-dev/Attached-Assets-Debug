import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useState, createContext, useContext } from "react";
import { type User } from "@shared/schema";
import { getStoredUser, setStoredUser } from "@/lib/auth";
import { LanguageProvider } from "@/lib/language";
import LandingPage from "@/pages/Landing";
import BrowseServicesPage from "@/pages/BrowseServices";
import ServiceDetailPage from "@/pages/ServiceDetail";
import DashboardPage from "@/pages/Dashboard";
import ProviderProfilePage from "@/pages/ProviderProfile";
import AdminDashboard from "@/pages/AdminDashboard";
import ProviderRegistration from "@/pages/ProviderRegistration";
import NotFound from "@/pages/not-found";

type AuthUser = Omit<User, "password">;

interface AuthContextType {
  user: AuthUser | null;
  setUser: (u: AuthUser | null) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({ user: null, setUser: () => {}, logout: () => {} });
export function useAuth() { return useContext(AuthContext); }

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/services" component={BrowseServicesPage} />
      <Route path="/services/:id" component={ServiceDetailPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/providers/:id" component={ProviderProfilePage} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/provider-registration" component={ProviderRegistration} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [user, setUserState] = useState<AuthUser | null>(getStoredUser);

  const setUser = (u: AuthUser | null) => {
    setUserState(u);
    setStoredUser(u);
  };
  const logout = () => setUser(null);

  return (
    <LanguageProvider>
      <AuthContext.Provider value={{ user, setUser, logout }}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </QueryClientProvider>
      </AuthContext.Provider>
    </LanguageProvider>
  );
}

export default App;
