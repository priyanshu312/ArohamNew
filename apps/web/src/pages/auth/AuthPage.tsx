// Login and sign-up, from the agency's login page: art panel on the left,
// one short form on the right. Email + one-time code (the agency drew a
// mobile number; our accounts are keyed by email). All logic is in
// useAuthFlow; this file only renders it.
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useAuthFlow, type AuthFlow, type AuthTab } from "@/features/auth";
import { OtpFields } from "./OtpFields";
import "@/styles/agency/pages/login.css";
import { useSeo, PRIVATE_PAGES } from "@/seo";

const ART = "https://images.unsplash.com/photo-1705575480602-8bbd28173fdc?auto=format&fit=crop&w=900&h=1100&q=70";
const RESEND_AFTER = 60;
// Latest date of birth allowed (computed once; a page open past midnight is fine).
const TODAY = new Date().toISOString().slice(0, 10);

export function AuthPage({ defaultTab }: { defaultTab?: AuthTab } = {}) {
  useSeo(PRIVATE_PAGES.auth);
  const flow = useAuthFlow({ defaultTab });
  return (
    <div className="ish pg-login">
      <div className="wrap">
        <div className="auth">
          <div className="auth-art">
            <img src={ART} alt="" />
            <h2>Welcome to <em>Ishavya</em>.</h2>
            <ul className="ticks">
              <li>Book a 30-minute consultation with a verified astrologer</li>
              <li>Your birth details stay private</li>
              <li>Orders and consultations in one place</li>
            </ul>
          </div>
          <div className="auth-form">
            {flow.step === "email" && <EmailStep flow={flow} />}
            {flow.step === "otp" && <CodeStep flow={flow} />}
            {flow.step === "profile" && <ProfileStep flow={flow} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorLine({ text }: { text: string }) {
  return text ? <p className="form-err" role="alert">{text}</p> : null;
}

function EmailStep({ flow }: { flow: AuthFlow }) {
  const creating = flow.tab === "signup";
  const title = flow.astrologer
    ? (creating ? "Join as an astrologer" : "Astrologer login")
    : (creating ? "Create your account" : "Log in or sign up");
  const submit = (e: FormEvent) => { e.preventDefault(); void flow.sendCode(); };
  return (
    <>
      {flow.notice && (
        <div className="note" role="status">
          <span>{flow.notice}</span>
          <button type="button" onClick={flow.dismissNotice} aria-label="Dismiss">✕</button>
        </div>
      )}
      <h1>{title}</h1>
      <p className="sub">We'll email you a one-time code. No password needed.</p>
      <ErrorLine text={flow.error} />
      <form onSubmit={submit} noValidate>
        {creating && (
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <input id="auth-name" className="input" autoComplete="name" value={flow.name}
              onChange={e => flow.setName(e.target.value)} autoFocus />
          </div>
        )}
        <div className="field" style={creating ? { marginTop: 14 } : undefined}>
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" className="input" type="email" inputMode="email" autoComplete="email"
            placeholder="you@example.com" value={flow.email} onChange={e => flow.setEmail(e.target.value)}
            autoFocus={!creating} />
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} disabled={flow.loading}>
          {flow.loading ? "Sending code…" : <>Get code <span className="arr">→</span></>}
        </button>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 16 }}>
          By continuing you agree to our <Link to="/terms" style={{ textDecoration: "underline" }}>terms</Link> and{" "}
          <Link to="/privacy" style={{ textDecoration: "underline" }}>privacy policy</Link>.
        </p>
      </form>
      {creating ? (
        <p className="muted" style={{ fontSize: 13.5, marginTop: 14 }}>
          Already have an account? <button type="button" onClick={() => flow.switchTab("signin")}
            style={{ color: "var(--saffron-dark)", fontWeight: 700 }}>Log in</button>
        </p>
      ) : (
        <p className="muted" style={{ fontSize: 13.5, marginTop: 14 }}>
          New to Ishavya? <button type="button" onClick={() => flow.switchTab("signup")}
            style={{ color: "var(--saffron-dark)", fontWeight: 700 }}>Create an account</button>
        </p>
      )}
      <p className="switch-role">
        {flow.astrologer
          ? <>Not an astrologer? <button type="button" onClick={flow.toggleAstrologer}>Customer login</button></>
          : <>Are you an astrologer? <button type="button" onClick={flow.toggleAstrologer}>Log in or join here</button></>}
      </p>
    </>
  );
}

// Remounted (by key) on every send, so it always starts from the top.
function ResendTimer({ onReady }: { onReady: () => void }) {
  const [left, setLeft] = useState(RESEND_AFTER);
  useEffect(() => {
    let t = RESEND_AFTER;
    const id = window.setInterval(() => {
      t -= 1;
      setLeft(t);
      if (t <= 0) { window.clearInterval(id); onReady(); }
    }, 1000);
    return () => window.clearInterval(id);
  }, [onReady]);
  return <>Resend in {left}s</>;
}

function CodeStep({ flow }: { flow: AuthFlow }) {
  const submit = (e: FormEvent) => { e.preventDefault(); void flow.verify(); };
  return (
    <>
      <h1>Enter the code</h1>
      <p className="sub">
        Sent to <b>{flow.sentTo || flow.email}</b> ·{" "}
        <button type="button" onClick={flow.changeEmail} style={{ color: "var(--saffron-dark)", fontWeight: 700 }}>Change</button>
      </p>
      <ErrorLine text={flow.error} />
      <form onSubmit={submit}>
        <OtpFields value={flow.otp} onChange={flow.setOtp} onComplete={code => void flow.verify(code)} disabled={flow.loading} />
        <button className="btn btn-primary btn-block" style={{ marginTop: 20 }} disabled={flow.loading}>
          {flow.loading ? "Checking…" : <>Verify and continue <span className="arr">→</span></>}
        </button>
        <p className="resend">
          Didn't get it? Check your spam folder, or{" "}
          <button type="button" onClick={flow.resend} disabled={!flow.canResend || flow.loading}>
            {flow.canResend ? "resend the code" : <ResendTimer key={flow.sendCount} onReady={flow.onResendReady} />}
          </button>
        </p>
      </form>
    </>
  );
}

function ProfileStep({ flow }: { flow: AuthFlow }) {
  const submit = (e: FormEvent) => { e.preventDefault(); void flow.completeProfile(); };
  return (
    <>
      <h1>A little about you</h1>
      <p className="sub">Only your name is needed. The rest helps your astrologer, and you can add it later.</p>
      <ErrorLine text={flow.error} />
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="auth-input-name">Full name</label>
          <input id="auth-input-name" className="input" autoComplete="name" value={flow.name}
            onChange={e => flow.setName(e.target.value)} autoFocus />
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="auth-input-phone">Mobile number <small>(optional)</small></label>
          <input id="auth-input-phone" className="input" type="tel" inputMode="numeric" maxLength={10}
            autoComplete="tel-national" value={flow.phone}
            onChange={e => flow.setPhone(e.target.value.replace(/\D/g, ""))} />
        </div>
        <div className="two" style={{ marginTop: 14 }}>
          <div className="field">
            <label htmlFor="auth-input-dob">Date of birth <small>(optional)</small></label>
            <input id="auth-input-dob" className="input" type="date" value={flow.dob}
              max={TODAY} onChange={e => flow.setDob(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="auth-input-gender">Gender <small>(optional)</small></label>
            <select id="auth-input-gender" value={flow.gender} onChange={e => flow.setGender(e.target.value)}>
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} disabled={flow.loading}>
          {flow.loading ? "Saving…" : <>Continue <span className="arr">→</span></>}
        </button>
      </form>
    </>
  );
}
