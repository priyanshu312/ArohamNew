// "What you can count on": the four standards, adapted for booked slots.
import { Reveal } from "@/components/site/Reveal";

export function Promise() {
  return (
<section className="promise">
  <div className="wrap">
    <Reveal className="promise-box">
      <div className="promise-top">
        <div><h2>What you can <em>count on</em>, every time.</h2></div>
        <p>Astrology is personal. These are the standards we hold ourselves to with every consultation and every order.</p>
      </div>
      <div className="promises">
        <div className="pr-item"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></span><h4>Your sessions stay private</h4><p>We never share your birth details or conversations with anyone, and you can delete them anytime.</p></div>
        <div className="pr-item"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /><path d="m15.5 4.5 1.5 1.5 3-3" /></svg></span><h4>Astrologers we've met</h4><p>Every astrologer is interviewed in person and tested on real charts before joining.</p></div>
        <div className="pr-item"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 3h12l3 6-9 12L3 9Z" /><path d="M3 9h18M9 3l3 18 3-18" /></svg></span><h4>Certified, never guessed</h4><p>Every gemstone and rudraksha ships with a lab report you can verify yourself.</p></div>
        <div className="pr-item"><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span><h4>Clear pricing, upfront</h4><p>You see the price of a slot before you book it, and every payment in your orders.</p></div>
      </div>
    </Reveal>
  </div>
</section>
  );
}
