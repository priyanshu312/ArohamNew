// "Sourced with care": shop tabs, four featured products, then the rows.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { SHOP_TABS, type HomeModel, type Rail } from "@/features/home";
import { FEATURE_PUJA } from "@/config/features";

const Arrow = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={d} /></svg>;

function RailRow({ rail }: { rail: Rail }) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = () => {
    const r = row.current;
    if (r) setEdges({ start: r.scrollLeft < 4, end: r.scrollLeft + r.clientWidth >= r.scrollWidth - 4 });
  };
  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const measure = () => setEdges({ start: r.scrollLeft < 4, end: r.scrollLeft + r.clientWidth >= r.scrollWidth - 4 });
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [rail.products.length]);
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className="rail-sec" aria-label={rail.title + rail.accent}>
      <div className="rail-head">
        <div><h3>{rail.title}<em>{rail.accent}</em></h3><p>{rail.detail}</p></div>
        <div className="rail-tools">
          <Link to={rail.href} className="link">View all</Link>
          <div className="rail-nav">
            <button type="button" aria-label="Scroll left" disabled={edges.start} onClick={() => scroll(-1)}><Arrow d="m15 6-6 6 6 6" /></button>
            <button type="button" aria-label="Scroll right" disabled={edges.end} onClick={() => scroll(1)}><Arrow d="m9 6 6 6-6 6" /></button>
          </div>
        </div>
      </div>
      <div className="rail products compact" ref={row} onScroll={update}>
        {rail.products.map(p => <ProductCard key={p.id} product={p} reveal={false} />)}
      </div>
    </section>
  );
}

export function ShopRails({ featured, rails }: Pick<HomeModel, "featured" | "rails">) {
  if (!featured.length) return null;
  return (
    <section className="sec" id="shop" style={FEATURE_PUJA ? undefined : { paddingTop: "20px" }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>Sourced with <em>care</em>,<br />sent with intention.</h2></div>
          <Link to="/shop" className="link">View all products</Link>
        </Reveal>
        <Reveal as="nav" className="tabs" aria-label="Shop sections">
          {SHOP_TABS.map((t, i) => <Link key={t.label} to={t.href} className={i === 0 ? "tab active" : "tab"} style={{ display: "inline-flex", alignItems: "center" }}>{t.label}</Link>)}
        </Reveal>
        <div className="products compact">
          {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
        {rails.length > 0 && <div className="rails">{rails.map(r => <RailRow key={r.id} rail={r} />)}</div>}
        <div className="sec-cta">
          <Link to="/shop" className="btn btn-primary">Shop all products <span className="arr">→</span></Link>
        </div>
      </div>
    </section>
  );
}
