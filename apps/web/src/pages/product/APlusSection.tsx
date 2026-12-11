// The image-led sections under the buy box: banner, three proof tiles, the
// journey from source to door, the comparison and what's in the box.
import type { IshavyaProduct } from "@ishavya/shared-types";
import { Reveal } from "@/components/site/Reveal";
import { aplusFor, comparisonRows, inTheBox, JOURNEY } from "@/features/product";
import { unsplashSrcSet } from "@/lib/responsiveImage";

const ICONS = [
  <g key="pin"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></g>,
  <g key="flask"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3" /></g>,
  <g key="person"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></g>,
  <g key="flame"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></g>,
  <g key="truck"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></g>,
];

const Cell = ({ v }: { v: true | false | string }) =>
  v === true ? <span className="ap-y" aria-label="Yes">✓</span> : v === false ? <span className="ap-n" aria-label="No">✕</span> : <span className="ap-m">{v}</span>;

export function APlusSection({ product: p }: { product: IshavyaProduct }) {
  const a = aplusFor(p);
  return (
    <section className="ap" aria-label={`More about ${p.name}`}>
      <Reveal className="ap-banner">
        <img src={a.banner.img} srcSet={unsplashSrcSet(a.banner.img)} sizes="(max-width: 1400px) 100vw, 1360px" alt="" loading="lazy" decoding="async" />
        <div className="in"><h2>{a.banner.title}<em>{a.banner.accent}</em></h2><p>{a.banner.text}</p></div>
      </Reveal>
      <div className="ap-tiles grid-stagger">
        {a.tiles.map((t, i) => (
          <Reveal key={t.title} index={i}>
            <div className="ph"><img src={t.img} srcSet={unsplashSrcSet(t.img)} sizes="(max-width: 760px) 100vw, 33vw" alt="" loading="lazy" decoding="async" /></div>
            <h3>{t.title}</h3><p>{t.text}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="ap-journey">
        <h2>From source <em>to your door</em></h2>
        <ol>
          {JOURNEY.map(([t, d], i) => (
            <li key={t}>
              <span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">{ICONS[i]}</svg></span>
              <b>{t}</b><span>{d}</span>
            </li>
          ))}
        </ol>
      </Reveal>
      <div className="ap-split">
        <Reveal className="ap-compare">
          <h2>Why buy it <em>from Ishavya</em></h2>
          <table>
            <thead><tr><th /><th>Ishavya</th><th>Typical market</th></tr></thead>
            <tbody>{comparisonRows(a).map(([l, x, y]) => <tr key={l}><td>{l}</td><td><Cell v={x} /></td><td><Cell v={y} /></td></tr>)}</tbody>
          </table>
        </Reveal>
        <Reveal className="ap-side">
          <div className="ap-box">
            <h3>In the box</h3>
            <ul>{inTheBox(p, a).map(([x, y]) => <li key={x}><b>{x}</b><span>{y}</span></li>)}</ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
