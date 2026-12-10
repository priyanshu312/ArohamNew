// The agency footer. Links point at the site's real pages; features that
// aren't launching (newsletter, pujas, kits, wallet) are behind their switches.
import { Link } from "react-router";
import { FEATURE_KITS, FEATURE_NEWSLETTER, FEATURE_PUJA, FEATURE_WALLET } from "@/config/features";

const YEAR = new Date().getFullYear();

type FooterLink = { to: string; label: string; show?: boolean };

export const FOOTER_COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Consult",
    links: [
      { to: "/consult", label: "Book an astrologer" },
      { to: "/pujas", label: "Book a puja", show: FEATURE_PUJA },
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

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="f-top">
          <div>
            {FEATURE_NEWSLETTER ? (
              <h3>A short note from the stars,<br /><em>every Monday.</em></h3>
            ) : (
              <h3>Guidance for every<br /><em>step of your path.</em></h3>
            )}
            {FEATURE_NEWSLETTER && (
              <form className="news" onSubmit={e => e.preventDefault()}>
                <input type="email" placeholder="Your email address" required aria-label="Email" />
                <button type="submit">Subscribe →</button>
              </form>
            )}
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
