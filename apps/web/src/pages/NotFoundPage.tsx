// The agency 404: a way home, site search, and the main sections.
import { Link } from "react-router";
import { FEATURE_PUJA } from "@/config/features";
import { openSiteSearch } from "@/components/site/openSearch";
import "@/styles/agency/pages/404.css";
import { useSeo, PRIVATE_PAGES } from "@/seo";

export function NotFoundPage() {
  useSeo(PRIVATE_PAGES.notFound);
  return (
    <div className="ish pg-404">
      <div className="wrap nf">
        <div>
          <h1>This page has <em>wandered off</em>.</h1>
          <p className="lede">The link may be old, or the address may have a typo. Everything else is right where you left it.</p>
          <div className="nf-acts">
            <Link to="/" className="btn btn-primary">Back to home <span className="arr">→</span></Link>
            <button type="button" className="btn btn-light" onClick={openSiteSearch}>Search the site</button>
          </div>
          <div className="nf-links">
            <h2>Or go straight to</h2>
            <div>
              <Link className="chip" to="/consult">Talk to an astrologer</Link>
              <Link className="chip" to="/shop">Sacred shop</Link>
              {FEATURE_PUJA && <Link className="chip" to="/pujas">Book a puja</Link>}
              <Link className="chip" to="/profile">My account</Link>
              <Link className="chip" to="/contact">Help &amp; contact</Link>
            </div>
          </div>
        </div>
        <div className="nf-art" aria-hidden="true"><span className="orbit"><i></i></span><span className="orbit o2"><i></i></span><span className="core">404</span></div>
      </div>
    </div>
  );
}
