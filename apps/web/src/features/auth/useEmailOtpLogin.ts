// Email one-time-code login for customers and astrologers.
// The page owns what's on screen (tabs, code boxes, panels); this owns the
// rules and the calls, and signs the person in.
import { useAuth } from "@ishavya/shared-auth";
import { updateProfile } from "@/features/account/api";
import { astrologerStatus, customerStatus, sendEmailOtp, verifyEmailOtp } from "./api";
import { astrologerProfileFrom, rememberAstrologer } from "./astrologerSession";

export const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export type SendOtpOutcome =
  | { status: "sent"; sentTo: string }
  | { status: "invalid-email" }
  | { status: "name-required" }
  | { status: "blocked" }
  /** Signing in with an email that has no account: the page switches to sign-up. */
  | { status: "not-registered" }
  | { status: "error"; message: string };

export type VerifyOtpOutcome =
  | { status: "signed-in"; role: "customer" | "astrologer" }
  | { status: "invalid-code"; message: string }
  | { status: "blocked" }
  | { status: "astrologer-missing" }
  /** No account came back and no name was given: ask for profile details. */
  | { status: "needs-profile" }
  | { status: "error"; message: string };

const BLOCKED = "Sorry, you are blocked. Can't login.";

export function useEmailOtpLogin() {
  const { login } = useAuth();

  const sendOtp = async (input: {
    email: string;
    name: string;
    tab: "signin" | "signup";
    astrologer: boolean;
  }): Promise<SendOtpOutcome> => {
    const email = input.email.trim().toLowerCase();
    if (!isValidEmail(email)) return { status: "invalid-email" };
    if (input.tab === "signup" && !input.astrologer && !input.name.trim()) return { status: "name-required" };

    try {
      const account = input.astrologer ? await astrologerStatus(email) : await customerStatus(email);
      if (account.blocked) return { status: "blocked" };
      if (input.tab === "signin" && !account.exists) return { status: "not-registered" };
    } catch (err: any) {
      return { status: "error", message: err?.message || "Could not reach the server. Please try again." };
    }

    try {
      return { status: "sent", sentTo: await sendEmailOtp(email) };
    } catch (err: any) {
      return { status: "error", message: err?.message || "Could not send the OTP. Please try again." };
    }
  };

  const verifyOtp = async (input: {
    email: string;
    code: string;
    name: string;
    phone: string;
    astrologer: boolean;
  }): Promise<VerifyOtpOutcome & { userId?: string }> => {
    const email = input.email.trim().toLowerCase();
    const phone = input.phone.replace(/\D/g, "");
    let result;
    try {
      result = await verifyEmailOtp({ email, code: input.code, fullName: input.name.trim(), phone, astrologer: input.astrologer });
    } catch (err: any) {
      if (err?.status === 403) return { status: "blocked" };
      return { status: "invalid-code", message: err?.message || "Invalid or expired code. Please try again." };
    }

    if (input.astrologer) {
      const astro = result.astrologer || result.user;
      if (!astro?.id) return { status: "astrologer-missing" };
      if (String(astro.status).toUpperCase() === "BLOCKED") return { status: "blocked" };
      const profile = astrologerProfileFrom(astro);
      rememberAstrologer(astro, profile);
      login({
        id: astro.id,
        email: astro.email || null,
        user_metadata: { full_name: profile.name, phone: astro.phone || phone || null, role: "astrologer" },
        role: "astrologer",
        astrologerProfile: profile,
      });
      return { status: "signed-in", role: "astrologer" };
    }

    const user = result.user;
    if (!user?.id) {
      // Only possible with an older backend that verifies without returning the account.
      return input.name.trim() ? { status: "error", message: "We couldn't open your account. Please try again." } : { status: "needs-profile" };
    }
    if (String(user.status).toUpperCase() === "BLOCKED") return { status: "blocked" };
    login({
      id: user.id,
      email: user.email || email,
      user_metadata: { full_name: user.full_name || input.name.trim() || "Devotee", phone: user.phone || phone || null },
    });
    return { status: "signed-in", role: "customer", userId: user.id };
  };

  /** Saves the details asked for on the profile step, then signs the customer in. */
  const completeProfile = async (input: {
    userId: string;
    email: string;
    name: string;
    phone: string;
    dob: string;
    gender: string;
  }): Promise<{ ok: true } | { ok: false; message: string }> => {
    const phone = input.phone.replace(/\D/g, "");
    try {
      await updateProfile({ fullName: input.name.trim(), phone, dob: input.dob || "", gender: input.gender || "" });
    } catch {
      /* non-fatal: the account exists; details can be added later from the profile page */
    }
    login({
      id: input.userId,
      email: input.email.trim().toLowerCase() || null,
      user_metadata: { full_name: input.name.trim(), phone: phone || null },
    });
    return { ok: true };
  };

  return { sendOtp, verifyOtp, completeProfile, blockedMessage: BLOCKED };
}
