// Product photos: thumbnails beside the main photo, the favourite button and
// the product's tag. A product with one photo shows no thumbnails.
import { useState } from "react";
import type { IshavyaProduct } from "@ishavya/shared-types";
import { useWishlist } from "@ishavya/shared-state";
import { useCustomerOnly } from "@/features/auth";

const PICK = "Astrologer's pick";

export function Gallery({ product: p }: { product: IshavyaProduct }) {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const customerOnly = useCustomerOnly();
  const photos = (p.images ?? []).filter(Boolean);
  const shots = photos.length ? photos : [p.img];
  // Keyed by product, so another option starts again on its first photo.
  const [pick, setPick] = useState({ id: p.id, i: 0 });
  const i = pick.id === p.id ? Math.min(pick.i, shots.length - 1) : 0;
  const wished = isInWishlist(p.id);
  const tag = p.badges?.[0];

  return (
    <div className="gallery" style={shots.length > 1 ? undefined : { gridTemplateColumns: "minmax(0,1fr)" }}>
      {shots.length > 1 && (
        <div className="thumbs">
          {shots.map((src, n) => (
            <button key={src + n} type="button" className={n === i ? "on" : ""} aria-label={`Photo ${n + 1}`} aria-pressed={n === i} onClick={() => setPick({ id: p.id, i: n })}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="stage">
        {/* The main photo is the largest thing on the page: fetch it first. */}
        <img src={shots[i]} alt={p.name} {...{ fetchpriority: "high" }} />
        <button
          type="button"
          className={wished ? "p-fav on" : "p-fav"}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${p.name} from favourites` : `Save ${p.name} to favourites`}
          onClick={customerOnly(() => toggleWishlist(p))}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.7a4.2 4.2 0 0 1 7.5 2.5c0 5.7-7.5 10.3-7.5 10.3Z" /></svg>
        </button>
        {tag && <span className={tag === PICK ? "p-tag rec" : "p-tag"}>{tag}</span>}
      </div>
    </div>
  );
}
