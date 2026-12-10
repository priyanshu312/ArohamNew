// "Watch your remedy being made ready": the process film with its chapters.
// There's no film yet; set FILM_SRC and the player plays it, jumping to the
// chapter picked. Until then "Process film coming soon" shows on play.
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/site/Reveal";

/** The process film's URL. Empty until the video is ready. */
export const FILM_SRC = "";
const DURATION = 168;

const CHAPTERS = [
  { t: 0, ts: "0:00", title: "Sourced at origin", text: "Rudraksha from Nepal, gemstones from Sri Lanka and Burma, bought only from suppliers we know." },
  { t: 42, ts: "0:42", title: "Lab-tested and certified", text: "X-ray for every rudraksha, an IGI or GIA report for every gemstone. The certificate number stays with your order." },
  { t: 85, ts: "1:25", title: "Pran pratishtha in your name", text: "Our pandits energise it with Vedic mantras, your name and your gotra. You get the recording." },
  { t: 130, ts: "2:10", title: "Sealed and sent", text: "Tamper-proof box with the original certificate, the puja recording and a wearing guide." },
];

export function ProcessFilm({ src = FILM_SRC }: { src?: string }) {
  const [chapter, setChapter] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [soon, setSoon] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const soonTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (soonTimer.current) clearTimeout(soonTimer.current); }, []);

  const play = (i: number) => {
    if (!src || !video.current) {
      setSoon(true);
      if (soonTimer.current) clearTimeout(soonTimer.current);
      soonTimer.current = setTimeout(() => setSoon(false), 2200);
      return;
    }
    video.current.currentTime = CHAPTERS[i].t;
    setPlaying(true);
    void video.current.play();
  };
  const pick = (i: number) => { setChapter(i); if (playing) play(i); };
  const current = CHAPTERS[chapter];

  return (
<section className="sec film" id="process">
  <div className="wrap">
    <Reveal className="sec-head">
      <div><h2>Watch your remedy being <em>made ready</em>.</h2></div>
      <p>Every rudraksha and gemstone goes through the same four steps before it reaches you. Pick a step to jump straight to it.</p>
    </Reveal>
    <div className="film-grid">
      <Reveal className={["player", playing && "playing", soon && "soon"].filter(Boolean).join(" ")} id="player">
        <img src="https://images.unsplash.com/photo-1705575480602-8bbd28173fdc?auto=format&fit=crop&w=1400&h=788&q=75" alt="A rudraksha on rose petals beside a lit diya, ready for pran pratishtha" loading="lazy" />
        <video ref={video} src={src || undefined} playsInline controls preload="none"></video>
        <button type="button" className="play" aria-label="Play the process film" onClick={() => play(chapter)}><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" /></svg></button>
        <div className="p-meta"><div><small>Now showing</small><b>{current.title}</b></div><span className="p-dur">2:48 · full process</span></div>
        <div className="p-soon">Process film coming soon</div>
        <div className="p-bar"><span style={{ width: `${(current.t / DURATION) * 100 + 8}%` }}></span></div>
      </Reveal>
      <Reveal as="ol" className="chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c.t} className={i === chapter ? "on" : undefined}>
            <button type="button" onClick={() => pick(i)}><span className="ts">{c.ts}</span><div><b>{c.title}</b><small>{c.text}</small></div></button>
          </li>
        ))}
      </Reveal>
    </div>
    <Reveal className="usp">
      <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 3h12l3 6-9 12L3 9Z" /><path d="M3 9h18" /></svg></span><div><b>Lab certificate with every stone</b><small>Check the report number on the lab's own website.</small></div></div>
      <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></svg></span><div><b>Energised in your name</b><small>One sankalp per order, never a batch puja.</small></div></div>
      <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg></span><div><b>Video proof, every time</b><small>The recording of your pran pratishtha, sent on WhatsApp.</small></div></div>
      <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg></span><div><b>Insured, pan-India delivery</b><small>Sealed packing, delivered in 5–7 days.</small></div></div>
    </Reveal>
  </div>
</section>
  );
}
