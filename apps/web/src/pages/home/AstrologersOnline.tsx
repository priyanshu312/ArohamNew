// "Astrologers online": filter chips over the astrologer cards.
import { Link, useNavigate } from "react-router";
import { Reveal } from "@/components/site/Reveal";
import { AstroCard } from "@/components/site/AstroCard";
import type { HomeModel } from "@/features/home";

type Props = Pick<HomeModel, "chips" | "chip" | "setChip" | "astrologers">;

export function AstrologersOnline({ chips, chip, setChip, astrologers }: Props) {
  const navigate = useNavigate();
  if (!astrologers.length && chip === chips[0]) return null;
  return (
    <section className="sec" id="consult" style={{ paddingTop: "20px" }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div><h2>Astrologers <em>online</em></h2></div>
          <Link to="/consult" className="link">View all astrologers</Link>
        </Reveal>
        <Reveal className="filters" role="group" aria-label="Filter astrologers">
          {chips.map(c => (
            <button key={c} type="button" className={c === chip ? "chip active" : "chip"} aria-pressed={c === chip} onClick={() => setChip(c)}>{c}</button>
          ))}
        </Reveal>
        <div className="astro-grid">
          {astrologers.map((a, i) => (
            <AstroCard key={a.id} astrologer={a} index={i} onBook={x => navigate(`/consult?book=${encodeURIComponent(x.id)}`)} />
          ))}
        </div>
        <div className="sec-cta">
          <Link to="/consult" className="btn btn-primary">Talk to an astrologer <span className="arr">→</span></Link>
        </div>
      </div>
    </section>
  );
}
