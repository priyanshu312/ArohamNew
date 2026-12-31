// Cart, favourites, checkout and My account for an astrologer login: those
// belong to customer accounts, so say so and offer the way back.
import { Link, useNavigate } from "react-router";
import { useAuth } from "@ishavya/shared-auth";
import "@/styles/agency/pages/404.css";
import { useSeo, PRIVATE_PAGES } from "@/seo";

export function CustomerOnlyPage() {
  useSeo(PRIVATE_PAGES.customersOnly);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const signOut = async () => {
    await logout();
    navigate("/auth");
  };
  return (
    <div className="ish pg-404">
      <div className="wrap nf">
        <div>
          <h1>This page is for <em>customers</em></h1>
          <p className="lede">You're signed in as an astrologer. To buy or book, sign in with a customer account.</p>
          <div className="nf-acts">
            <Link to="/astrologer" className="btn btn-primary">Go to your dashboard <span className="arr">→</span></Link>
            <button type="button" className="btn btn-light" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </div>
    </div>
  );
}
