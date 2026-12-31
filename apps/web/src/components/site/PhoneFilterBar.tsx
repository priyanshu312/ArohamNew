// The agency's v2 phone filter bar (shop and astrologer list): a search
// button that opens a search field, a Filter button that opens the filter
// drawer, and a row of chips. It sticks under the header on phones. On wider
// screens the buttons and the field are hidden by the agency CSS and only the
// chips row shows, where the page wants it (`chipsOnDesktop`).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FilterIcon, SearchIcon } from "./icons";

export function PhoneFilterBar({ q, setQ, placeholder, filtersActive, onOpenFilters, chips, chipsClassName = "chips-row", chipsId, chipsLabel }: {
  q: string;
  setQ: (q: string) => void;
  placeholder: string;
  /** Highlights the Filter button when any filter or a non-default sort is on. */
  filtersActive: boolean;
  onOpenFilters: () => void;
  chips?: ReactNode;
  chipsClassName?: string;
  /** `mcats` hides the chips on desktop (the shop's tiles do that job there). */
  chipsId?: string;
  chipsLabel?: string;
}) {
  const [searching, setSearching] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (searching) input.current?.focus(); }, [searching]);

  const toggleSearch = () => {
    // Closing the field also clears its search, as in the agency's page.
    if (searching && q) setQ("");
    setSearching(!searching);
  };

  return (
    <div className={searching ? "mf searching" : "mf"}>
      <div className="mf-row">
        <button type="button" className="m-ctl" aria-label="Search" aria-expanded={searching} onClick={toggleSearch}>
          <SearchIcon strokeWidth={1.8} />
        </button>
        <button type="button" className={filtersActive ? "m-ctl on" : "m-ctl"} onClick={onOpenFilters}>
          <FilterIcon /> Filter
        </button>
        {chips && <div className={chipsClassName} id={chipsId} role="group" aria-label={chipsLabel}>{chips}</div>}
      </div>
      <label className="search-box mf-search">
        <SearchIcon strokeWidth={1.8} />
        <input ref={input} type="search" placeholder={placeholder} aria-label={placeholder} value={q} onChange={e => setQ(e.target.value)} />
      </label>
    </div>
  );
}
