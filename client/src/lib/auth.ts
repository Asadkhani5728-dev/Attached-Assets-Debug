import { type User } from "@shared/schema";

const STORAGE_KEY = "skillserv_user";

export function getStoredUser(): Omit<User, "password"> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.id || !parsed?.email) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (!parsed.fullName) {
      parsed.fullName = parsed.username || parsed.email.split("@")[0];
    }
    return parsed;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function setStoredUser(user: Omit<User, "password"> | null) {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_KEY);
}
