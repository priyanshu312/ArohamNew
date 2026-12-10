// Browser storage, behind one small API. Only hooks and lib code use it; views
// and pages never touch localStorage/sessionStorage directly (see .oxlintrc.json).
import { safeLocalStorage, safeSessionStorage } from "@ishavya/shared-utils/storage";

export const sessionStore = {
  getString(key: string): string | null {
    return safeSessionStorage.getItem(key);
  },
  getJSON<T>(key: string): T | null {
    const raw = safeSessionStorage.getItem(key);
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  },
  set(key: string, value: unknown): void {
    safeSessionStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  },
  remove(key: string): void {
    safeSessionStorage.removeItem(key);
  },
};

export const localStore = {
  getString(key: string): string | null {
    return safeLocalStorage.getItem(key);
  },
  getJSON<T>(key: string): T | null {
    const raw = safeLocalStorage.getItem(key);
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  },
  set(key: string, value: unknown): void {
    safeLocalStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  },
  remove(key: string): void {
    safeLocalStorage.removeItem(key);
  },
};
