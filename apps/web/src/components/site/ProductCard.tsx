// The agency product card (v2): photo, tag, favourite, then name, subtitle,
// price and "Add to cart" under the details. Cart and favourites come from the shared state.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { IshavyaProduct } from "@ishavya/shared-types";
import { useCart, useWishlist } from "@ishavya/shared-state";
import { useProductEvents } from "@/features/product";
import { useCustomerOnly, useIsAstrologer, showCustomerOnlyNote } from "@/features/auth";
import { inr } from "./format";
import { useReveal } from "./useReveal";

const PICK = "Astrologer's pick";

/** A listing card; a family card (several near-identical listings shown as one) opens the family. */
type CardProduct = IshavyaProduct & { familyKey?: string; familyCount?: number };

/**
 * `reveal={false}` for cards in a horizontal row, which the agency shows without the fade.
 * `rating` adds the shop's star line under the name, when the product has reviews.
 */
export function ProductCard({ product: p, index = 0, reveal: fade = true, rating = false }: {
  product: CardProduct; index?: number; reveal?: boolean; rating?: boolean;
}) {
  const reveal = useReveal(index);
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const track = useProductEvents();
  const customerOnly = useCustomerOnly();
  const astrologer = useIsAstrologer();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const href = p.familyKey ? `/shop?family=${p.familyKey}` : `/shop/${p.slug}`;
  const tag = p.badges?.[0];
  const wished = isInWishlist(p.id);
  const soldOut = p.stock != null && Number(p.stock) <= 0 && !p.variantCount;
  const open = () => { if (!p.familyKey) track(p.id, "view_product"); };
  const reviews = Number(p.reviews) || 0;

  const add = () => {
    if (astrologer) return showCustomerOnlyNote();
    addToCart(p, 1, false);
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div ref={fade ? reveal.ref : undefined} className={fade ? `product ${reveal.className}` : "product"} style={fade ? reveal.style : undefined} data-id={p.id}>
      <div className="p-img">
        <Link to={href} className="p-link" aria-label={p.name} onClick={open}>
          <img src={p.img} alt={p.name} loading="lazy" />
        </Link>
        {tag && <span className={tag === PICK ? "p-tag rec" : "p-tag"}>{tag}</span>}
        {!p.familyKey && <button
          type="button"
          className={wished ? "p-fav on" : "p-fav"}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${p.name} from favourites` : `Save ${p.name} to favourites`}
          onClick={customerOnly(() => toggleWishlist(p))}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.7a4.2 4.2 0 0 1 7.5 2.5c0 5.7-7.5 10.3-7.5 10.3Z" /></svg>
        </button>}
      </div>
      <Link to={href} className="p-info" onClick={open}>
        <div>
          <h4>{p.name}</h4>
          {rating && reviews > 0 && <div className="p-rating"><i>★</i> {(Number(p.rating) || 0).toFixed(1)} · {reviews.toLocaleString("en-IN")} {reviews === 1 ? "review" : "reviews"}</div>}
          {p.subtitle && <div className="sub">{p.subtitle}</div>}
        </div>
        <span className="pr">{p.variantCount || p.familyKey ? `From ${inr(p.price)}` : inr(p.price)}</span>
      </Link>
      {p.familyKey ? (
        <Link to={href} className="p-add">See all {p.familyCount} types</Link>
      ) : p.variantCount ? (
        <Link to={href} className="p-add" onClick={open}>See {p.variantCount} options</Link>
      ) : soldOut ? (
        <button type="button" className="p-add" disabled>Out of stock</button>
      ) : (
        <button type="button" className={added ? "p-add done" : "p-add"} aria-label={`Add ${p.name} to cart`} onClick={add}>
          {added ? "Added ✓" : "Add to cart"}
        </button>
      )}
    </div>
  );
}
