// "From reading to remedy": how a consultation leads to the right remedy.
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";

export function Bridge() {
  return (
<section className="sec bridge">
  <div className="wrap bridge-grid">
    <Reveal>
      <h2>From reading<br />to <em>remedy</em>, without guesswork.</h2>
      <p>When an astrologer suggests a stone or a puja, you shouldn't have to hunt for it on a marketplace and hope it's real. Here, the recommendation and the remedy come from the same trusted source.</p>
      <div style={{ marginTop: "34px" }}><Link to="/consult" className="btn btn-primary">Book a consultation <span className="arr">→</span></Link></div>
    </Reveal>
    <Reveal as="ol" className="steps">
      <li><span className="k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="22" height="22"><path d="M4 5h16v11H9l-5 4Z" /><path d="M8 10h8" /></svg></span><div><h4>Consult</h4><p>Your astrologer reads your chart and explains what's at play.</p></div><span className="t">30 min</span></li>
      <li><span className="k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="22" height="22"><path d="M6 3h12v18l-6-4-6 4Z" /></svg></span><div><h4>Recommend</h4><p>Remedies are added to your profile — stone, weight, metal, day to wear.</p></div><span className="t">Saved for you</span></li>
      <li><span className="k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="22" height="22"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></svg></span><div><h4>Source &amp; energise</h4><p>We pick it, certify it and perform prana pratishtha in your name.</p></div><span className="t">2–3 days</span></li>
      <li><span className="k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="22" height="22"><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></svg></span><div><h4>Follow up</h4><p>A free 10-minute check-in after 40 days to see how it's going.</p></div><span className="t">On us</span></li>
    </Reveal>
  </div>
</section>
  );
}
