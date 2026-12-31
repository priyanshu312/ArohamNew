// A product the astrologer recommended in chat. "Add to cart" turns into a
// − 1 + stepper once it is in the cart, so the customer sees it was added and
// how many. Sold-out and removed products say so instead of offering a button.
import { useCart } from "@ishavya/shared-state";
import { inr } from "@/components/site/format";

const LINE_STYLE = { marginTop: 8, background: "var(--cream)", borderRadius: 12, padding: 8, color: "var(--ink)" } as const;

export function ChatProductLine({ product, slug, onAddToCart }: {
  /** The live product, or null when it is no longer sold. */
  product: any | null;
  /** The recommended product's slug, kept when the product is gone. */
  slug?: string | null;
  onAddToCart: (product: any) => void;
}) {
  const { items, updateQty, removeFromCart } = useCart();

  if (!product) {
    if (!slug) return null;
    return (
      <span className="mini-line" style={LINE_STYLE}>
        <span />
        <span><small>The recommended product is no longer available.</small></span>
      </span>
    );
  }

  const stock = Number(product.stock);
  const soldOut = Number.isFinite(stock) && stock <= 0;
  const qty = items.find((i) => i.product.id === product.id)?.qty || 0;
  const atLimit = Number.isFinite(stock) && stock > 0 && qty >= stock;

  return (
    <span className="mini-line" style={LINE_STYLE}>
      {product.img ? <img src={product.img} alt="" /> : <span />}
      <span><b>{product.name}</b><small>{soldOut ? "Sold out" : inr(product.price)}</small></span>
      {soldOut ? (
        <button type="button" className="btn btn-light btn-sm" disabled>Sold out</button>
      ) : qty > 0 ? (
        <span className="qty" style={{ height: 34 }} role="group" aria-label={`${product.name} in your cart`}>
          <button type="button" aria-label={qty === 1 ? `Remove ${product.name} from cart` : `Decrease ${product.name}`}
            onClick={() => (qty === 1 ? removeFromCart(product.id) : updateQty(product.id, -1))}>−</button>
          <span aria-live="polite">{qty}</span>
          <button type="button" aria-label={`Increase ${product.name}`} disabled={atLimit}
            title={atLimit ? "That's all we have in stock" : undefined}
            onClick={() => updateQty(product.id, 1)}>+</button>
        </span>
      ) : (
        <button type="button" className="btn btn-dark btn-sm" onClick={() => onAddToCart(product)}>Add to cart</button>
      )}
    </span>
  );
}
