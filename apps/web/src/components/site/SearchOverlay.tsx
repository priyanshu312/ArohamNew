// Full-screen search, opened from the header icon or the "/" key.
// Mounted only while open, so its data loads on first use.
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { useSiteSearch, type SearchHit } from "@/features/search";
import { SearchIcon } from "./icons";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Section({ title, hits, onPick }: { title: string; hits: SearchHit[]; onPick: () => void }) {
  if (!hits.length) return null;
  return (
    <>
      <h6>{title}</h6>
      {hits.map(h => (
        <Link key={h.href + h.title} to={h.href} onClick={onPick}>
          <img className={h.round ? "r" : undefined} src={h.image} alt="" />
          <div><b>{h.title}</b><small>{h.detail}</small></div>
          <span className="pr">{h.price != null ? inr(h.price) : ""}</span>
        </Link>
      ))}
    </>
  );
}

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { query, setQuery, results, nothingFound, suggestions } = useSiteSearch();
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); };
  }, [onClose]);

  const first = results && [...results.astrologers, ...results.products, ...results.posts][0];

  return (
    <div className="srch open" role="dialog" aria-label="Search Ishavya" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="srch-box">
        <label className="srch-in">
          <SearchIcon strokeWidth={1.8} />
          <input
            ref={input}
            type="search"
            placeholder="Search astrologers, gemstones, articles…"
            aria-label="Search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && first) { navigate(first.href); onClose(); } }}
          />
          <kbd>Esc</kbd>
        </label>
        <div className="srch-res">
          {!results && (
            <>
              <h6>Popular searches</h6>
              <div className="srch-sugg">
                {suggestions.map(s => (
                  <button key={s} type="button" className="chip" onClick={() => { setQuery(s); input.current?.focus(); }}>{s}</button>
                ))}
              </div>
            </>
          )}
          {results && !nothingFound && (
            <>
              <Section title="Astrologers" hits={results.astrologers} onPick={onClose} />
              <Section title="Shop" hits={results.products} onPick={onClose} />
              <Section title="Blog" hits={results.posts} onPick={onClose} />
            </>
          )}
          {nothingFound && (
            <p style={{ padding: "24px 10px", color: "var(--muted)" }}>
              Nothing found for “{query}”. Try{" "}
              <Link to="/consult" onClick={onClose} style={{ display: "inline", padding: 0, textDecoration: "underline" }}>asking an astrologer</Link>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
