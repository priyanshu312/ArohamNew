// Free Kundli: a Vedic birth-chart PDF. Anyone can read the page; making the
// report needs sign-in, and each account gets one (features/kundli).
//
// The form shows only once signed in: sign-in opens the separate /auth page,
// so anything typed before it would be lost on the way.
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { PageHero } from "@/components/site/PageHero";
import { useKundli, type Gender } from "@/features/kundli";
import { SUPPORT } from "@/config/support";
import { KUNDLI_PAGE, useSeo } from "@/seo";
import "@/styles/agency/pages/kundli.css";

const INCLUDED = [
  "Your birth details, Panchang and Avakhada chakra (nakshatra, gan, nadi, yoni and your name letter)",
  "Your Lagna chart, Surya and Chandra charts, and 15 divisional charts from D2 to D60",
  "Where each planet sits: sign, house, nakshatra and its lord",
  "KP system: cusps, sub-lords and ruling planets",
  "Shadbala and Ashtakvarga planet strengths",
  "Vimshottari and Yogini dasha timelines",
];

const GENDERS: Gender[] = ["Male", "Female"];

/** Today as the date input wants it (YYYY-MM-DD), in local time. */
function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ConsultLink() {
  return <Link to="/consult" className="btn btn-light">Talk to an astrologer about it <span className="arr">→</span></Link>;
}

function KundliPanel() {
  const k = useKundli();
  const [today] = useState(todayInput);
  const submit = (e: FormEvent) => { e.preventDefault(); void k.submit(); };

  if (!k.signedIn) {
    return (
      <div className="card kd-panel">
        <span className="card-title">Make your Kundli</span>
        <h3>Sign in to get your free report</h3>
        <p className="kd-note">It's free. Each account gets one Kundli, made from your date, time and place of birth.</p>
        <button type="button" className="btn btn-primary" onClick={k.signIn}>Sign in to get your free Kundli <span className="arr">→</span></button>
      </div>
    );
  }

  if (k.loading) {
    return (
      <div className="card kd-panel kd-wait" role="status" aria-live="polite">
        <span className="kd-spin" aria-hidden="true" />
        <h3>Making your Kundli</h3>
        <p className="kd-note">{k.progress}</p>
        <p className="kd-small">This usually takes under a minute. Please keep this page open.</p>
      </div>
    );
  }

  if (k.file) {
    return (
      <div className="card kd-panel" role="status">
        <span className="card-title">Your Kundli is ready</span>
        <h3>It's downloading now</h3>
        <p className="kd-note">Keep the PDF somewhere safe: each account gets one free Kundli. If the download didn't start, download it again here while this page is open.</p>
        <div className="kd-actions">
          <button type="button" className="btn btn-primary" onClick={k.downloadAgain}>Download again</button>
          <ConsultLink />
        </div>
      </div>
    );
  }

  if (k.statusLoading) {
    return <div className="card kd-panel" role="status"><p className="kd-note">Checking your account…</p></div>;
  }

  if (k.statusError) {
    return (
      <div className="card kd-panel" role="alert">
        <p className="kd-note">Couldn't check your account right now.</p>
        <button type="button" className="btn btn-light" onClick={k.retryStatus}>Try again</button>
      </div>
    );
  }

  if (k.status === "done") {
    return (
      <div className="card kd-panel">
        <span className="card-title">Already made</span>
        <h3>You've made your free Kundli</h3>
        <p className="kd-note">
          Each account gets one. If you've lost the PDF, write to us at <a className="link" href={`mailto:${SUPPORT.email}`}>{SUPPORT.email}</a>.
        </p>
        <div className="kd-actions"><ConsultLink /></div>
      </div>
    );
  }

  if (k.status === "pending") {
    return (
      <div className="card kd-panel" role="status">
        <h3>Your Kundli is being made</h3>
        <p className="kd-note">It started a moment ago, maybe in another tab. Please check again in a minute.</p>
        <button type="button" className="btn btn-light" onClick={k.retryStatus}>Check again</button>
      </div>
    );
  }

  return (
    <form className="card kd-panel" onSubmit={submit} noValidate aria-label="Your birth details">
      <span className="card-title">Your birth details</span>
      <div className="form-grid">
        <div className="field full"><label htmlFor="kName">Name <small>(printed on the report)</small></label>
          <input className="input" id="kName" autoComplete="name" maxLength={60} value={k.form.name} onChange={e => k.setField("name", e.target.value)} /></div>
        <div className="field full"><span className="kd-label" id="kGender">Gender</span>
          <div className="chips-row" role="radiogroup" aria-labelledby="kGender">
            {GENDERS.map(g => (
              <button key={g} type="button" role="radio" aria-checked={k.form.gender === g} className={k.form.gender === g ? "chip active" : "chip"} onClick={() => k.setField("gender", g)}>{g}</button>
            ))}
          </div></div>
        <div className="field"><label htmlFor="kDate">Date of birth</label>
          <input className="input" id="kDate" type="date" min="1900-01-01" max={today} value={k.form.date} onChange={e => k.setField("date", e.target.value)} /></div>
        <div className="field"><label htmlFor="kTime">Time of birth</label>
          <input className="input" id="kTime" type="time" value={k.form.time} onChange={e => k.setField("time", e.target.value)} />
          <span className="hint">As exact as you can; it sets your ascendant.</span></div>
        <div className="field full kd-place"><label htmlFor="kPlace">Place of birth</label>
          <input className="input" id="kPlace" autoComplete="off" placeholder="Start typing your town, e.g. Varanasi" maxLength={120}
            role="combobox" aria-expanded={k.suggestions.length > 0} aria-controls="kPlaceList" aria-autocomplete="list"
            value={k.form.place} onChange={e => k.setField("place", e.target.value)} />
          {k.suggestions.length > 0 && (
            <ul className="kd-suggest" id="kPlaceList" role="listbox" aria-label="Matching places">
              {k.suggestions.map(m => (
                <li key={m.label} role="option" aria-selected={false}>
                  <button type="button" onClick={() => k.choosePlace(m)}>{m.label}</button>
                </li>
              ))}
            </ul>
          )}
          {k.form.pick
            ? <span className="hint kd-picked">✓ {k.form.pick.label}</span>
            : k.searching
              ? <span className="hint">Looking for places…</span>
              : k.searchFailed
                ? <span className="hint">Couldn't look up places right now. Please try again in a moment.</span>
                : k.form.place.trim().length >= 3 && k.suggestions.length === 0
                  ? <span className="hint">No matching place yet. Try the nearest town or city.</span>
                  : <span className="hint">Pick your town from the list, so the chart uses the right place.</span>}
        </div>
      </div>
      {k.error && <p className="form-err" role="alert" style={{ marginTop: 18 }}>{k.error}</p>}
      <button className="btn btn-primary kd-submit">Make my free Kundli <span className="arr">→</span></button>
      <p className="kd-small">One free Kundli per account, so please check your details. Your birth details are used only to calculate the chart and are not saved.</p>
    </form>
  );
}

export function KundliPage() {
  useSeo(KUNDLI_PAGE);
  return (
    <div className="ish pg-kundli">
      <PageHero
        crumb="Free Kundli"
        title="Your free "
        accent="Kundli"
        lede="A detailed Vedic birth chart as a PDF, made from your date, time and place of birth. Free, one per account."
      />
      <div className="wrap kd-grid">
        <div>
          <h2 className="sec-title">What's in your <em>report</em></h2>
          <ul className="ticks">{INCLUDED.map(t => <li key={t}>{t}</li>)}</ul>
          <p className="kd-aside">
            A chart shows the pattern; an astrologer reads it. To understand what yours means for your work, relationships or health, <Link className="link" to="/consult">book a consultation</Link>.
          </p>
        </div>
        <KundliPanel />
      </div>
    </div>
  );
}
