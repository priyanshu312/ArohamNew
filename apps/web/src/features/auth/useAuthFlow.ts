// The whole login / sign-up flow as one hook: which step is showing, the form
// values, and every action. The page only renders what this returns.
//
// Steps: "email" (enter email, plus name when creating an account)
//        → "otp" (enter the emailed code)
//        → "profile" (new customers only: optional details), then done.
import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuth } from "@ishavya/shared-auth";
import { useEmailOtpLogin } from "./useEmailOtpLogin";
import { authSession } from "./authSession";

// How many digits the login code has. Twilio Verify sends 6; Supabase's email
// codes are 8. This one number sizes the boxes, the paste handler and the
// length check together. Read as a literal `import.meta.env.VITE_...`
// expression: Vite only substitutes that exact shape.
export const OTP_LENGTH = (() => {
  const raw = Number(import.meta.env.VITE_OTP_LENGTH);
  return Number.isInteger(raw) && raw >= 4 && raw <= 10 ? raw : 6;
})();

export type AuthStep = "email" | "otp" | "profile";
export type AuthTab = "signin" | "signup";

const AUTH_PATHS = ["/login", "/auth", "/signup"];

export function useAuthFlow({ defaultTab }: { defaultTab?: AuthTab } = {}) {
  const { closeAuth } = useAuth();
  const otpLogin = useEmailOtpLogin();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTab = searchParams.get("tab") || searchParams.get("mode") || authSession.getTab();
  const initialTab: AuthTab =
    defaultTab ?? (window.location.pathname === "/signup" || urlTab === "signup" ? "signup" : "signin");

  const [step, setStep] = useState<AuthStep>("email");
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [astrologer, setAstrologer] = useState(
    searchParams.get("role") === "astrologer" || searchParams.get("mode") === "astrologer",
  );
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [otp, setOtp] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [sentTo, setSentTo] = useState("");
  // The account id /auth/otp/verify created or matched. The profile step must
  // write to this row, never a fresh id (that orphaned the details before).
  const [userId, setUserId] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(false);
  // Bumped on every send so the resend countdown restarts.
  const [sendCount, setSendCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<string>(() => authSession.getNotice());

  // Stable, so the resend timer does not restart on every render.
  const onResendReady = useCallback(() => setCanResend(true), []);

  const clearOtp = () => setOtp(Array(OTP_LENGTH).fill(""));

  const finish = () => {
    closeAuth(true);
    const redirectTo = searchParams.get("redirect") || searchParams.get("returnUrl");
    if (redirectTo) navigate(redirectTo, { replace: true });
    else if (AUTH_PATHS.includes(window.location.pathname)) navigate("/", { replace: true });
  };

  const switchTab = (t: AuthTab) => {
    setTab(t);
    setStep("email");
    clearOtp();
    setError("");
    authSession.setTab(t);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("tab", t);
      return next;
    }, { replace: true });
  };

  const toggleAstrologer = () => {
    setAstrologer(a => !a);
    setError("");
  };

  const dismissNotice = () => {
    setNotice("");
    authSession.clearNotice();
  };

  const sendCode = async () => {
    if (loading) return;
    setError("");
    setLoading(true);
    const r = await otpLogin.sendOtp({ email, name, tab, astrologer });
    setLoading(false);
    switch (r.status) {
      case "sent":
        setSentTo(r.sentTo);
        clearOtp();
        setCanResend(false);
        setSendCount(n => n + 1);
        setStep("otp");
        return;
      case "invalid-email":
        setError("Please enter a valid email address.");
        return;
      case "name-required":
        setError("Please enter your full name to create an account.");
        return;
      case "blocked":
        setError(otpLogin.blockedMessage);
        return;
      case "not-registered":
        setTab("signup");
        setError(astrologer
          ? "That email isn't registered yet. Enter your name to create an astrologer account."
          : "Looks like you're new here. Enter your name to create an account.");
        return;
      case "error":
        setError(r.message);
        return;
    }
  };

  const verify = async (code?: string) => {
    if (loading) return;
    const joined = typeof code === "string" ? code : otp.join("");
    if (joined.length < OTP_LENGTH) {
      setError(`Please enter all ${OTP_LENGTH} digits of the code.`);
      return;
    }
    setError("");
    setLoading(true);
    const r = await otpLogin.verifyOtp({ email, code: joined, name, phone, astrologer });
    setLoading(false);
    switch (r.status) {
      case "signed-in":
        if (r.userId) setUserId(r.userId);
        if (r.role === "astrologer") {
          closeAuth(true);
          navigate("/astrologer");
        } else {
          finish();
        }
        return;
      case "needs-profile":
        if (r.userId) setUserId(r.userId);
        setStep("profile");
        return;
      case "blocked":
        setError(otpLogin.blockedMessage);
        return;
      case "astrologer-missing":
        setError("That email isn't registered. Please create an astrologer account.");
        return;
      case "invalid-code":
      case "error":
        clearOtp();
        setError(r.message);
        return;
    }
  };

  const resend = () => {
    if (!canResend) return;
    void sendCode();
  };

  const changeEmail = () => {
    setStep("email");
    clearOtp();
    setError("");
  };

  const completeProfile = async () => {
    if (loading) return;
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!userId) {
      setError("Your session has expired. Please verify your email again.");
      setStep("email");
      return;
    }
    setError("");
    setLoading(true);
    await otpLogin.completeProfile({ userId, email, name, phone, dob, gender });
    setLoading(false);
    finish();
  };

  return {
    step, tab, astrologer, email, name, phone, dob, gender, otp, otpLength: OTP_LENGTH,
    sentTo, canResend, sendCount, loading, error, notice,
    setEmail, setName, setPhone, setDob, setGender, setOtp,
    switchTab, toggleAstrologer, dismissNotice,
    sendCode, verify, resend, onResendReady, changeEmail, completeProfile,
  };
}

export type AuthFlow = ReturnType<typeof useAuthFlow>;
