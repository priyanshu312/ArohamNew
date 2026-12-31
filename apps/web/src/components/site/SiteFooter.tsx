// The agency footer. Links point at the site's real pages; features that
// aren't launching (newsletter, pujas, kits, wallet) are behind their switches.
import { Link } from "react-router";
import { FEATURE_KITS, FEATURE_KUNDLI, FEATURE_NEWSLETTER, FEATURE_PUJA, FEATURE_WALLET } from "@/config/features";
import { useNewsletter } from "@/features/support";

const YEAR = new Date().getFullYear();

type FooterLink = { to: string; label: string; show?: boolean };

export const FOOTER_COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Consult",
    links: [
      { to: "/consult", label: "Talk to an astrologer" },
      { to: "/pujas", label: "Book a puja", show: FEATURE_PUJA },
      { to: "/kundli", label: "Free Kundli", show: FEATURE_KUNDLI },
      { to: "/blog", label: "Blog" },
      { to: "/auth?role=astrologer&tab=signup", label: "Join as an astrologer" },
    ],
  },
  {
    title: "Shop",
    links: [
      { to: "/shop?category=Rudraksha", label: "Rudraksha" },
      { to: "/shop?category=Gemstone", label: "Gemstones" },
      { to: "/shop?category=Yantra", label: "Yantras" },
      { to: "/shop?categories=Mala,Bracelet", label: "Malas & bracelets" },
      { to: "/kits", label: "Remedy kits", show: FEATURE_KITS },
      { to: "/shop", label: "Shop everything" },
    ],
  },
  {
    title: "Help",
    links: [
      { to: "/about", label: "About Ishavya" },
      { to: "/profile", label: "My account" },
      { to: "/profile?tab=orders", label: "My orders" },
      { to: "/track", label: "Track an order" },
      { to: "/wallet", label: "Wallet & payments", show: FEATURE_WALLET },
      { to: "/shipping", label: "Shipping" },
      { to: "/returns", label: "Cancellation & refunds" },
      { to: "/faq", label: "FAQ" },
      { to: "/contact", label: "Contact & support" },
    ],
  },
];

function NewsletterForm() {
  const n = useNewsletter();
  return (
    <>
      <h3>Get tips and offers<br /><em>by email.</em></h3>
      <form className="news" onSubmit={n.submit} noValidate>
        <input type="email" placeholder="Your email address" aria-label="Email" value={n.email} onChange={e => n.setEmail(e.target.value)} disabled={n.sending} />
        <button type="submit" disabled={n.sending}>{n.done ? "Subscribed ✓" : n.sending ? "Saving…" : "Subscribe →"}</button>
      </form>
      {n.error && <p role="alert" style={{ color: "#F5B3A8", fontSize: 13.5, marginTop: 10 }}>{n.error}</p>}
    </>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="f-top">
          <div>
            {FEATURE_NEWSLETTER ? <NewsletterForm /> : <h3>Guidance for every<br /><em>step of your path.</em></h3>}
          </div>
          <div className="f-cols">
            {FOOTER_COLUMNS.map(col => (
              <div key={col.title}>
                <h5>{col.title}</h5>
                {col.links.filter(l => l.show !== false).map(l => <Link key={l.to} to={l.to}>{l.label}</Link>)}
              </div>
            ))}
          </div>
        </div>
        <div className="f-bot">
          <span>
            © {YEAR} Ishavya. Astrology offers guidance, not guarantees.{" "}
            <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/disclaimer">Disclaimer</Link>
          </span>
          <div className="trust"><span>Secure UPI &amp; card payments</span><span>Lab-certified stones</span><span>Pan-India delivery</span></div>
        </div>
        <div className="f-logo" aria-hidden="true">
          <svg className="f-mark" viewBox="0 0 673 673"><use href="#lg-body" fill="url(#lg-gold)" /><use href="#lg-flame" fill="#F26A1B" /></svg>
          <svg className="f-word" viewBox="0 0 1395 162"><use href="#lg-word" fill="url(#lg-gold)" /></svg>
        </div>
      </div>
    </footer>
  );
}
