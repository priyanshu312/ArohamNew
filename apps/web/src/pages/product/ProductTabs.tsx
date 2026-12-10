// Description, specifications, how to use, energising, and reviews.
import type { ReactNode } from "react";
import type { IshavyaProduct } from "@ishavya/shared-types";
import { isCertified } from "@/features/product";

export type TabKey = "desc" | "specs" | "use" | "energy" | "reviews";

const USE_STEPS = [
  "Unbox carefully and keep it in a clean place.",
  "Cleanse it with Gangajal or incense smoke.",
  "Place it in the recommended direction, usually East or North-east.",
  "Offer a flower, light a diya, and chant the associated mantra.",
  "Keep up regular worship for 40 days.",
];

const paragraphs = (p: IshavyaProduct): string[] => {
  const d = p.description;
  const list = Array.isArray(d) ? d : d ? d.split(/\n{2,}/) : [];
  const out = list.map(s => s.trim()).filter(Boolean);
  return out.length ? out : p.shortDesc ? [p.shortDesc] : [];
};

export function ProductTabs({ product: p, tab, setTab, reviewCount, reviews }: {
  product: IshavyaProduct; tab: TabKey; setTab: (t: TabKey) => void; reviewCount: number; reviews: ReactNode;
}) {
  const specs = ([["Material", p.material], ["Size", p.size], ["Category", p.category], ["Helps with", p.purpose]] as const)
    .filter(([, v]) => !!v);
  const tabs: [TabKey, string, ReactNode][] = [
    ["desc", "Description", (
      <div key="desc" className="prose" style={{ maxWidth: 780 }}>
        {paragraphs(p).map((t, i) => <p key={i}>{t}</p>)}
        {!!p.benefits?.length && <ul className="ticks">{p.benefits.map(b => <li key={b}>{b}</li>)}</ul>}
        <p>Every order is checked by an astrologer against the birth details you share. If we think it doesn’t suit your chart, we’ll call you before it ships.</p>
      </div>
    )],
    ...(specs.length ? [["specs", "Specifications", (
      <div key="specs" className="kv" style={{ maxWidth: 560 }}>{specs.map(([k, v]) => [<div key={k}>{k}</div>, <div key={k + "v"}>{v}</div>])}</div>
    )] as [TabKey, string, ReactNode]] : []),
    ["use", "How to use", (
      <ol key="use" className="ticks" style={{ maxWidth: 680 }}>{USE_STEPS.map(s => <li key={s}>{s}</li>)}</ol>
    )],
    ["energy", "Energising & certificate", (
      <ul key="energy" className="ticks" style={{ maxWidth: 680 }}>
        <li>{isCertified(p) ? "Tested by an independent lab. The original report, with its number, ships with your order." : "Made by craftspeople we have worked with for years, and quality-checked before packing."}</li>
        <li>Pran pratishtha by our pandits with your name and gotra, recorded on video and sent to you on WhatsApp.</li>
        <li>Sealed in a tamper-proof box with a wearing guide.</li>
      </ul>
    )],
    ["reviews", `Reviews (${reviewCount.toLocaleString("en-IN")})`, reviews],
  ];

  return (
    <section className="pd-tabs" id="product-tabs">
      <div className="utabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`t-${k}`}
            className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tabs.map(([k, , body]) => (
        <div key={k} className={tab === k ? "tabpane on" : "tabpane"} id={`t-${k}`} role="tabpanel" aria-labelledby={`tab-${k}`} hidden={tab !== k}>
          {body}
        </div>
      ))}
    </section>
  );
}
