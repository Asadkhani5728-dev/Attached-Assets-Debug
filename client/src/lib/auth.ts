import { type User } from "@shared/schema";

const STORAGE_KEY = "skillserv_user";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getStoredUser(): Omit<User, "password"> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // Strictly validate all required fields — any missing or malformed field → clear and logout
    const id = parsed?.id;
    const email = parsed?.email;
    const role = parsed?.role;

    const isValid =
      typeof id === "string" && UUID_REGEX.test(id) &&
      typeof email === "string" && email.includes("@") &&
      (role === "customer" || role === "provider");

    if (!isValid) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    if (!parsed.fullName) {
      parsed.fullName = parsed.username || email.split("@")[0];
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
