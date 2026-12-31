// About Ishavya, from the agency's about page. Figures and founders come from
// config/brandFacts; the agency's rating badge stays behind its switch.
// Phones (agency v2) get a shorter intro and photo step cards (Journey) in
// place of the two icon grids.
import { Link } from "react-router";
import { FEATURE_ABOUT_STATS } from "@/config/features";
import { FOUNDERS, TRUST_FIGURES, initials } from "@/config/brandFacts";
import { useRevealAll } from "@/components/site/useReveal";
import { Journey } from "@/components/site/Journey";
import "@/styles/agency/pages/about.css";
import { useSeo, STATIC_PAGES } from "@/seo";

export function AboutPage() {
  useSeo(STATIC_PAGES["/about"]);
  const reveal = useRevealAll();
  return (
    <div className="ish pg-about" ref={reveal}>
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: "36px" }}><Link to="/">Home</Link><span>About us</span></nav>
        <section className="ab-hero">
          <div className="rv">
            <h1>Astrology that <em>helps</em>, not frightens.</h1>
            <p className="lede">
              <span className="more-d">Ishavya began with a simple frustration. Too many people were being told to fear their charts, then sold expensive remedies they didn't need, often fakes. We wanted a place where guidance is honest, remedies are genuine, and nothing is sold unless your chart calls for it.</span>
              <span className="only-m">Too many people are told to fear their charts, then sold remedies they don't need. Here guidance is honest, remedies are genuine, and nothing is sold unless your chart calls for it.</span>
            </p>
            <div className="cta"><Link to="/consult" className="btn btn-primary">Meet our astrologers <span className="arr">→</span></Link><Link to="/#process" className="btn btn-light">See our process</Link></div>
          </div>
          <div className="ab-media rv">
            <div className="ph"><img src="https://images.unsplash.com/photo-1770626894265-bdb99db109f1?auto=format&fit=crop&w=900&h=880&q=75&crop=faces" alt="The Ishavya team at work" /></div>
            {FEATURE_ABOUT_STATS && <div className="badge"><b>4.8★</b><span>from 1.2 lakh+<br />verified reviews</span></div>}
          </div>
        </section>
        <div className="numbers rv">
          {TRUST_FIGURES.map(f => (
            <div key={f.label.join(" ")}><b>{f.n}{f.sup}</b><span>{f.label.join(" ").toLowerCase()}</span></div>
          ))}
        </div>
        <section className="story">
          <div className="sec-head rv"><h2>What we <em>believe</em></h2><p>Three promises every astrologer, pandit and member of our team works by.</p></div>
          <div className="princ grid-stagger">
            <div className="rv"><div className="top"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10Z" /></svg></span><i>01</i></div><h3>No fear-selling</h3><p>Our astrologers explain what a period asks of you. They are trained never to frighten a client into buying.</p></div>
            <div className="rv"><div className="top"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></svg></span><i>02</i></div><h3>Remedy last, not first</h3><p>Mantra, habit and patience come before gemstones. Many sessions end with "nothing to buy," and that's a good session.</p></div>
            <div className="rv"><div className="top"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M6 3h12l3 6-9 12L3 9Z" /><path d="M3 9h18" /></svg></span><i>03</i></div><h3>Proof, not promises</h3><p>Lab reports for every gemstone, X-ray for every rudraksha, and a video of the energising ceremony in your name.</p></div>
          </div>
          <Journey set="believe" phoneOnly />
        </section>
      </div>
      <section className="section-gap" style={{ background: "var(--maroon-deep)", color: "#fff" }}>
        <div className="wrap vet">
          <div className="rv"><h2 className="sec-title" style={{ color: "#fff" }}>How we choose our <em style={{ color: "var(--marigold)" }}>astrologers</em></h2><p style={{ color: "rgba(255,255,255,.75)", maxWidth: "440px" }}>Fewer than 1 in 10 applicants make it onto Ishavya. Here's what they go through.</p><Link to="/auth?role=astrologer&tab=signup" className="btn" style={{ background: "var(--marigold)", color: "var(--ink)", marginTop: "26px" }}>Apply as an astrologer <span className="arr">→</span></Link></div>
          <ol className="rv"><li><div><b>Credentials checked</b><span>Education, lineage and years of practice, verified.</span></div></li><li><div><b>Blind chart test</b><span>They read charts of people whose lives we know, without being told who they are.</span></div></li><li><div><b>In-person interview</b><span>With our senior panel, about ethics as much as skill.</span></div></li><li><div><b>Ongoing reviews</b><span>Every session is rated. Anyone who pushes remedies or causes fear is removed.</span></div></li></ol>
        </div>
      </section>
      <section className="section-gap">
        <div className="wrap prod">
          <div className="prod-steps grid-stagger">
            <div className="rv"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg></span><b>Sourced at the origin</b><span>Gemstones and rudraksha come from trusted mines and growers, never from anonymous wholesalers.</span></div>
            <div className="rv"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M6 3h12l3 6-9 12L3 9Z" /><path d="M3 9h18" /></svg></span><b>Tested in a lab</b><span>Every gemstone carries an independent lab report. Every rudraksha is X-rayed to count its mukhis.</span></div>
            <div className="rv"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></svg></span><b>Energised by pandits</b><span>Each piece is consecrated with mantra in your name, and we send you a video of the ceremony.</span></div>
            <div className="rv"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 12l5 5L19 7" /></svg></span><b>Honest pricing</b><span>One clear price with no inflated "astrological" markups, and the report and certificate included.</span></div>
          </div>
          <div className="prod-copy rv"><h2 className="sec-title">How we choose our <em>products</em></h2><p>Most remedies sold online are never checked. Ours are checked at every step before they reach you.</p><div className="tags"><span>Lab-certified gemstones</span><span>X-rayed rudraksha</span><span>Energised in your name</span></div><Link to="/shop" className="btn btn-primary">Browse the shop <span className="arr">→</span></Link></div>
          <Journey set="choose" phoneOnly />
        </div>
      </section>
      <div className="wrap team-sec">
        <div className="sec-head rv"><h2>The people <em>behind</em> Ishavya</h2><p>Four co-founders, equal partners, who look after your consultations and remedies.</p></div>
        <div className="team four grid-stagger">
          {FOUNDERS.map(f => (
            <div className="m rv" key={f.name}>
              <div className="ph" aria-hidden="true">{f.photo ? <img src={f.photo} alt="" /> : <span className="ini">{initials(f.name)}</span>}</div>
              <div><b>{f.name}</b><span>{f.role}</span></div>
            </div>
          ))}
        </div>
      </div>
      <div className="wrap">
        <div className="ab-cta rv"><div><h2>Have a question on <em>your mind</em>?</h2><p>Book a 30-minute consultation with a verified astrologer.</p></div><div className="cta"><Link to="/consult" className="btn btn-primary">Talk to an astrologer <span className="arr">→</span></Link><Link to="/contact" className="btn btn-light">Contact us</Link></div></div>
      </div>
    </div>
  );
}
