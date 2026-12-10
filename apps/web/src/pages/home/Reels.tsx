// "Seen it, worn it, filmed it": short customer videos with what's in them.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import { IshPortal } from "@/components/site/IshPortal";
import { inr } from "@/components/site/format";
import type { Reel } from "@/features/home";

const Eye = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;

function ReelModal({ reels, start, onClose }: { reels: Reel[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const go = useCallback((d: number) => setI(x => (x + d + reels.length) % reels.length), [reels.length]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); };
  }, [onClose, go]);
  const r = reels[i];
  return (
    <div className="reel-modal open" role="dialog" aria-label={r.caption} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <button type="button" className="rm-btn rm-prev" aria-label="Previous reel" onClick={() => go(-1)}>←</button>
      <div className="rm-frame">
        {r.video ? <video src={r.video} poster={r.big} autoPlay playsInline controls /> : <><img src={r.big} alt="" /><span className="rm-note">Customer video plays here</span></>}
        <div className="rm-info">
          <b>{r.handle}</b><p>{r.caption}</p>
          {r.product && <Link to={`/shop/${r.product.slug}`} className="btn btn-primary" onClick={onClose}>Shop {r.product.name} <span className="arr">→</span></Link>}
        </div>
      </div>
      <button type="button" className="rm-btn rm-next" aria-label="Next reel" onClick={() => go(1)}>→</button>
      <button type="button" className="rm-btn rm-close" aria-label="Close" onClick={onClose}>✕</button>
    </div>
  );
}

export function Reels({ reels }: { reels: Reel[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  if (!reels.length) return null;
  return (
    <section className="sec" id="reels" style={{ paddingTop: "0" }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>Seen it, <em>worn</em> it, filmed it.</h2></div>
          <p>Short videos sent in by our customers. Tap one to watch, or shop what's in it.</p>
        </Reveal>
        <div className="reel-track">
          {reels.map((r, i) => (
            <Reveal className="reel-card" key={r.id} index={i}>
              <button type="button" className="reel" aria-label={`Play reel: ${r.caption}`} onClick={() => setOpen(i)}>
                <img src={r.poster} alt="" loading="lazy" />
                <span className="r-top"><span><Eye />{r.views}</span><span>{r.length}</span></span>
                <span className="r-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg></span>
                <span className="r-cap"><b>{r.handle}</b><p>{r.caption}</p></span>
              </button>
              {r.product && (
                <Link to={`/shop/${r.product.slug}`} className="r-prod">
                  <img src={r.product.img} alt="" loading="lazy" /><span>{r.product.name}<b>{inr(r.product.price)}</b></span>
                </Link>
              )}
            </Reveal>
          ))}
        </div>
      </div>
      {open != null && <IshPortal><ReelModal reels={reels} start={open} onClose={close} /></IshPortal>}
    </section>
  );
}
