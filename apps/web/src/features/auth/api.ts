// The only module that talks to the backend (and Supabase) for signing in.
import { api } from "@ishavya/shared-api";
import { applySupabaseAuth, supabase } from "@ishavya/shared-services";
import { localStore } from "@/lib/storage";

export type AccountStatus = { exists: boolean; blocked: boolean };

const isBlocked = (status: unknown) => String(status ?? "").toUpperCase() === "BLOCKED";

/** Whether a customer account exists for this email. Throws if the server can't be reached. */
export async function customerStatus(email: string): Promise<AccountStatus> {
  try {
    const res: any = await api(`/auth/user-by-email?email=${encodeURIComponent(email)}`);
    const exists = Boolean(res && (res.exists || res.id || res.email));
    return { exists, blocked: exists && isBlocked(res.status) };
  } catch (err: any) {
    if (err?.status === 404) return { exists: false, blocked: false };
    throw err;
  }
}

/** Whether an astrologer account exists for this email (unchanged: read straight from Supabase). */
export async function astrologerStatus(email: string): Promise<AccountStatus> {
  try {
    const { data } = await supabase.from("astrologers").select("status, email").ilike("email", email).limit(1);
    const row = data && data.length > 0 ? data[0] : null;
    return { exists: Boolean(row), blocked: Boolean(row) && isBlocked(row!.status) };
  } catch {
    return { exists: false, blocked: false };
  }
}

/** Sends the login code; returns the address it went to. */
export async function sendEmailOtp(email: string): Promise<string> {
  const r: any = await api("/auth/otp/send", { method: "POST", body: JSON.stringify({ email }) });
  return r?.email || email;
}

export interface VerifyInput {
  email: string;
  code: string;
  fullName?: string;
  phone?: string;
  astrologer?: boolean;
}

/**
 * Checks the code. The backend finds or creates the account (customer or
 * astrologer) and returns it with a session token, which is stored here.
 */
export async function verifyEmailOtp(input: VerifyInput): Promise<{ user: any | null; astrologer: any | null }> {
  const vr: any = await api("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      code: input.code,
      fullName: input.fullName || undefined,
      phone: input.phone || undefined,
      astrologer: input.astrologer || undefined,
      specialty: input.astrologer ? "Vedic Kundali" : undefined,
      experience: input.astrologer ? "5" : undefined,
    }),
  });
  if (vr?.token) {
    localStore.set("Ishavya_auth_token", vr.token);
    await applySupabaseAuth(vr.token);
  }
  return { user: vr?.user ?? null, astrologer: vr?.astrologer ?? null };
}
