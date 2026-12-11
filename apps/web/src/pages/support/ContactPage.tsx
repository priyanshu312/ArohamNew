// Help & contact, from the agency's contact page: three ways to reach us,
// common questions by topic, and a message form.
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useContactForm, CONTACT_TOPICS, FAQS, FAQ_TOPICS, type FaqTopic } from "@/features/support";
import { SUPPORT } from "@/config/support";
import { FaqList } from "./FaqList";
import "@/styles/agency/pages/contact.css";
import { useSeo, STATIC_PAGES } from "@/seo";

const svg = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ChatIcon = () => <svg {...svg}><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.5A8.4 8.4 0 1 1 21 11.5z" /></svg>;
const PhoneIcon = () => <svg {...svg}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>;
const MailIcon = () => <svg {...svg}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;

export function ContactPage() {
  useSeo(STATIC_PAGES["/contact"]);
  const c = useContactForm();
  const [topic, setTopic] = useState<FaqTopic>("consult");
  const submit = (e: FormEvent) => { e.preventDefault(); void c.submit(); };
  return (
    <div className="ish pg-contact">
      <section className="page-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>Help &amp; contact</span></nav>
          <h1>How can we <em>help</em>?</h1>
          <p className="lede">Real people, here to help. WhatsApp is the fastest way to reach us.</p>
        </div>
      </section>
      <div className="wrap">
        <div className="ways">
          <a className="way" href={SUPPORT.whatsappHref} target="_blank" rel="noopener noreferrer">
            <span className="ic" aria-hidden="true"><ChatIcon /></span><b>WhatsApp</b><span>{SUPPORT.phoneDisplay}</span><small>Fastest for order and booking questions</small>
          </a>
          <a className="way" href={SUPPORT.phoneHref}>
            <span className="ic" aria-hidden="true"><PhoneIcon /></span><b>Call us</b><span>{SUPPORT.phoneDisplay}</span><small>For orders and bookings</small>
          </a>
          <a className="way" href={`mailto:${SUPPORT.email}`}>
            <span className="ic" aria-hidden="true"><MailIcon /></span><b>Email</b><span>{SUPPORT.email}</span><small>For anything in detail</small>
          </a>
        </div>
        <div className="help">
          <div>
            <h2 className="sec-title">Common <em>questions</em></h2>
            <div className="faq-tabs chips-row" role="group" aria-label="Question topics">
              {FAQ_TOPICS.map(t => (
                <button key={t.id} type="button" className={t.id === topic ? "chip active" : "chip"} aria-pressed={t.id === topic} onClick={() => setTopic(t.id)}>{t.label}</button>
              ))}
            </div>
            <FaqList key={topic} items={FAQS[topic]} />
            <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>More answers in our <Link className="link" to="/faq">FAQ</Link>.</p>
          </div>
          {c.submitted ? (
            <div className="card" style={{ alignSelf: "start" }} role="status">
              <span className="card-title">Message sent</span>
              <p style={{ color: "var(--ink-2)" }}>Thank you, {c.form.name.split(" ")[0]}. We'll reply to {c.form.email} as soon as we can.</p>
              <button type="button" className="btn btn-light" style={{ marginTop: 18 }} onClick={c.reset}>Send another message</button>
            </div>
          ) : (
            <form className="card" style={{ alignSelf: "start" }} onSubmit={submit} noValidate aria-label="Send us a message">
              <span className="card-title">Send us a message</span>
              <div className="form-grid">
                <div className="field"><label htmlFor="cName">Name</label>
                  <input className="input" id="cName" autoComplete="name" value={c.form.name} onChange={e => c.setField("name", e.target.value)} /></div>
                <div className="field"><label htmlFor="cEmail">Email</label>
                  <input className="input" id="cEmail" type="email" autoComplete="email" value={c.form.email} onChange={e => c.setField("email", e.target.value)} /></div>
                <div className="field full"><label htmlFor="cTopic">Topic</label>
                  <select id="cTopic" value={c.form.topic} onChange={e => c.setField("topic", e.target.value)}>
                    {CONTACT_TOPICS.map(t => <option key={t}>{t}</option>)}
                  </select></div>
                <div className="field full"><label htmlFor="cOrder">Order or booking ID <small>(if any)</small></label>
                  <input className="input" id="cOrder" value={c.form.orderId} onChange={e => c.setField("orderId", e.target.value)} /></div>
                <div className="field full"><label htmlFor="cMsg">Message</label>
                  <textarea id="cMsg" value={c.form.message} onChange={e => c.setField("message", e.target.value)} /></div>
                {c.error && <p className="form-err full" role="alert">{c.error}</p>}
              </div>
              <button className="btn btn-primary" style={{ marginTop: 20 }} disabled={c.loading}>
                {c.loading ? "Sending…" : <>Send message <span className="arr">→</span></>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
