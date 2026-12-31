// The agency's v2 "journey" block (js/blocks.js): steps as small photo cards.
// On phones it replaces a page's icon grids (blocks.css hides .princ and
// .prod-steps there and shows .jn-m); desktop keeps the original grids.
// Photos are the agency's stock images, like the rest of their placeholders.
const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=450&q=75`;

export type JourneyStep = { img: string; title: string; text: string };

export const JOURNEYS = {
  believe: { numbered: false, steps: [
    { img: U("1795883103418-5d7d58d145d5"), title: "No fear-selling", text: "Our astrologers explain what a period asks of you. They are trained never to frighten a client into buying." },
    { img: U("1650809652935-2e5002ba40bf"), title: "Remedy last, not first", text: "Mantra, habit and patience come before gemstones. “Nothing to buy” is a good session." },
    { img: U("1705575472028-d92d0bba6608"), title: "Proof, not promises", text: "Lab reports for gemstones, X-ray for rudraksha, and a video of the energising in your name." },
  ] },
  choose: { numbered: true, steps: [
    { img: U("1678245687839-231ed039a18b"), title: "Sourced at the origin", text: "Trusted mines and growers, never anonymous wholesalers." },
    { img: U("1705575472028-d92d0bba6608"), title: "Tested in a lab", text: "Independent reports for gemstones. Rudraksha X-rayed to count mukhis." },
    { img: U("1721786838752-aada8c94d732"), title: "Energised by pandits", text: "Consecrated with mantra in your name, with a video of the ceremony." },
    { img: U("1622993361118-b6365d859ab6"), title: "Honest pricing", text: "One clear price, certificate included. No “astrological” markups." },
  ] },
} satisfies Record<string, { numbered: boolean; steps: JourneyStep[] }>;

/** `phoneOnly` wraps it in .jn-m, which shows only below 640px. */
export function Journey({ set, phoneOnly = false }: { set: keyof typeof JOURNEYS; phoneOnly?: boolean }) {
  const { numbered, steps } = JOURNEYS[set];
  const list = (
    <ol className="jn" style={{ ["--n" as string]: steps.length }}>
      {steps.map((s, i) => (
        <li className="rv" key={s.title}>
          <div className="jn-img"><img src={s.img} alt="" loading="lazy" />{numbered && <i>{i + 1}</i>}</div>
          <div className="jn-body"><h3>{s.title}</h3><p>{s.text}</p></div>
        </li>
      ))}
    </ol>
  );
  return phoneOnly ? <div className="jn-m">{list}</div> : list;
}
