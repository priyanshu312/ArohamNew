// Favourites, in the agency style: the same product cards as the shop (tap
// the heart to remove, or add to cart). Works signed in or out.
import { Link } from "react-router";
import { useWishlist } from "@ishavya/shared-state";
import { ProductCard } from "@/components/site/ProductCard";
import { useSeo, PRIVATE_PAGES } from "@/seo";

export function WishlistPage() {
  useSeo(PRIVATE_PAGES.wishlist);
  const { wishlist } = useWishlist();
  return (
    <div className="ish pg-wishlist">
      <section className="page-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>Favourites</span></nav>
          <h1>Your <em>favourites</em></h1>
          <p className="lede">{wishlist.length ? `${wishlist.length} saved ${wishlist.length === 1 ? "item" : "items"}.` : "Products you save show up here."}</p>
        </div>
      </section>
      <div className="wrap" style={{ paddingBottom: 100 }}>
        {wishlist.length ? (
          <div className="products">{wishlist.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        ) : (
          <div className="fav-empty">
            <b>No favourites yet</b>Tap the heart on any product to keep it here for later.<br />
            <Link to="/shop" className="btn btn-primary">Browse the shop <span className="arr">→</span></Link>
          </div>
        )}
      </div>
    </div>
  );
}
