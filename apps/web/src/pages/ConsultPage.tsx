// The consult page in the agency layout (astrologers.html, adapted for paid
// 30-minute slots): search, filters, sort, the astrologer grid, how it works
// and questions. Booking, your bookings, past chats and the chat itself open
// in their dialogs. All data and actions come from useConsult.
import { Fragment, useCallback, useState } from "react";
import { Link } from "react-router";
import "@/styles/agency/pages/astrologers.css";
import { AstroCard } from "@/components/site/AstroCard";
import { PhoneFilterBar } from "@/components/site/PhoneFilterBar";
import { useDrawerLock } from "@/components/site/useDrawerLock";
import { Reveal } from "@/components/site/Reveal";
import { inr } from "@/components/site/format";
import { FEATURE_LIVE_CHAT } from "@/config/features";
import { DEFAULT_SLOT_FEE, useConsult, type Astrologer, type SlotBooking } from "@/features/consult";
import { PastHistoryModal } from "@/components/consult/PastHistoryModal";
import { ConsultChatModal } from "@/components/consult/ConsultChatModal";
import { BookSlotModal } from "@/components/consult/BookSlotModal";
import { YourBookingsModal } from "@/components/consult/YourBookingsModal";
import { useSeo, STATIC_PAGES } from "@/seo";

const SORTS = [
  { value: "rec", label: "Recommended" },
  { value: "rating", label: "Highest rated" },
  { value: "exp", label: "Most experienced" },
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
] as const;

const HOW = [
  ["Pick an astrologer", "Read their skills and languages, and choose who feels right."],
  ["Choose a 30-minute slot", "See their open times for the coming days and pick one that suits you."],
  ["Pay to confirm", "Pay securely by UPI, card or netbanking. The slot is yours once paid."],
  ["Chat at your time", "Open the chat from Your bookings when your slot starts."],
];

const FAQ = [
  ["How do you choose your astrologers?", "Every astrologer is interviewed and tested on real charts before joining, and we review their sessions as they work with us."],
  ["Are my birth details and chats private?", "Yes. Your birth details are shared only with the astrologer you book, for your session. Your chats are not shared with anyone else."],
  ["What if I miss my slot?", "Your slot is held for its full 30 minutes, so you can still join late within that time. Contact us if something stopped you from joining at all."],
  ["Will the astrologer push me to buy remedies?", "No. Remedies are suggested only when they're genuinely relevant, and many are free (mantras, fasting, charity). You never have to buy anything from our shop."],
  ["Can I get a refund for a consultation?", "See our cancellation policy for when a booking can be refunded."],
];

export function ConsultPage() {
  useSeo(STATIC_PAGES["/consult"]);
  const c = useConsult();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useDrawerLock(drawerOpen, closeDrawer);
  const [notice, setNotice] = useState("");

  const startBookedChat = async (astro: Astrologer, booking: SlotBooking) => {
    const opened = await c.chat.openForBooking(astro, booking);
    if ("message" in opened) setNotice(opened.message);
  };
  // "Highest rated" only once someone has a rating.
  const sorts = SORTS.filter(s => s.value !== "rating" || c.hasRatings);
  const lowest = c.astrologers.length ? Math.min(...c.astrologers.map(a => a.consultationFee || DEFAULT_SLOT_FEE)) : 0;
  const pills = [
    ...(c.filters.online ? [{ key: "online", label: "Online now", remove: () => c.setOnline(false) }] : []),
    ...c.filters.skills.map(s => ({ key: `s:${s}`, label: s, remove: () => c.toggleSkill(s) })),
    ...c.filters.langs.map(l => ({ key: `l:${l}`, label: l, remove: () => c.toggleLanguage(l) })),
    ...(c.filters.q ? [{ key: "q", label: `“${c.filters.q}”`, remove: () => c.setSearch("") }] : []),
  ];

  return (
    <div className="ish pg-astrologers">
      <section className="page-hero consult-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>Astrologers</span></nav>
          <div className="ph-row">
            <div>
              <h1>Book an <em>astrologer</em></h1>
              <p className="lede">
                Every astrologer here was interviewed in person and tested on real charts.
                Book a 30-minute slot{lowest ? ` from ${inr(lowest)}` : ""} and pay when you book.
              </p>
              <label className="search-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input type="search" placeholder="Search by name, skill or language" aria-label="Search astrologers" value={c.filters.q} onChange={e => c.setSearch(e.target.value)} />
              </label>
            </div>
            <div className="hero-stats">
              {c.showOnline && <div><b>{c.onlineCount}</b><span>online right now</span></div>}
              <div><b>{c.astrologers.length}</b><span>{c.astrologers.length === 1 ? "astrologer" : "astrologers"}</span></div>
              {c.averageRating > 0 && <div><b>{c.averageRating.toFixed(1)}★</b><span>average rating</span></div>}
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <PhoneFilterBar
          q={c.filters.q} setQ={c.setSearch} placeholder="Search name, skill or language"
          filtersActive={pills.length > 0 || c.filters.sort !== "rec"} onOpenFilters={() => setDrawerOpen(true)}
          chipsClassName="concern-row" chipsLabel="Your consultations"
          chips={<>
            <button type="button" className="chip" onClick={c.openBookings}>Your bookings{c.bookings.length ? ` (${c.bookings.length})` : ""}</button>
            <button type="button" className="chip" onClick={c.history.open}>Past consultations</button>
          </>}
        />
        {notice && <p className="rv-err" role="alert" style={{ marginBottom: 16 }}>{notice}</p>}

        <div className="listing has-msort">
          <aside className={drawerOpen ? "sidebar open" : "sidebar"} aria-label="Filters">
            <div className="sb-head"><b>Filters</b><button type="button" onClick={c.clearFilters}>Clear all</button></div>
            <div className="fgroup m-sort"><h6>Sort by</h6>
              {sorts.map(s => (
                <label key={s.value} className="ck"><input type="radio" name="msort" checked={c.filters.sort === s.value} onChange={() => c.setSort(s.value as typeof c.filters.sort)} />{s.label}</label>
              ))}
            </div>
            {c.showOnline && <div className="fgroup"><label className="toggle">Online now <input type="checkbox" checked={c.filters.online} onChange={e => c.setOnline(e.target.checked)} /></label></div>}
            {c.skillOptions.length > 0 && (
              <div className="fgroup"><h6>Skill</h6>
                {c.skillOptions.map(o => (
                  <label key={o.value} className="ck"><input type="checkbox" checked={c.filters.skills.includes(o.value)} onChange={() => c.toggleSkill(o.value)} />{o.value}<small>{o.count}</small></label>
                ))}
              </div>
            )}
            {c.languageOptions.length > 0 && (
              <div className="fgroup"><h6>Language</h6>
                {c.languageOptions.map(o => (
                  <label key={o.value} className="ck"><input type="checkbox" checked={c.filters.langs.includes(o.value)} onChange={() => c.toggleLanguage(o.value)} />{o.value}<small>{o.count}</small></label>
                ))}
              </div>
            )}
          </aside>
          <div className="sb-backdrop" onClick={() => setDrawerOpen(false)} />

          <div>
            <div className="toolbar">
              <span className="count">
                {c.isLoading && !c.astrologers.length ? "Loading astrologers…" : <>Showing <b>{c.filtered.length}</b> of {c.astrologers.length} astrologers</>}
              </span>
              <div className="tb-right">
                <button type="button" className="btn btn-light btn-sm filter-btn" onClick={() => setDrawerOpen(true)}>Filters</button>
                <select className="select" aria-label="Sort by" value={c.filters.sort} onChange={e => c.setSort(e.target.value as typeof c.filters.sort)}>
                  {sorts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
            {pills.length > 0 && (
              <div className="active-filters">
                {pills.map(p => <button key={p.key} type="button" aria-label={`Remove filter ${p.label}`} onClick={p.remove}>{p.label}</button>)}
              </div>
            )}
            <div className="astro-grid">
              {c.isLoading && !c.astrologers.length ? (
                <div className="empty" style={{ gridColumn: "1/-1" }}><b>Loading astrologers…</b>One moment.</div>
              ) : c.filtered.length === 0 ? (
                <div className="empty" style={{ gridColumn: "1/-1" }}>
                  <b>No astrologer matches these filters</b>Try another skill or language.
                  {c.hasFilters && <div style={{ marginTop: 16 }}><button type="button" className="btn btn-dark btn-sm" onClick={c.clearFilters}>Clear filters</button></div>}
                </div>
              ) : (
                c.filtered.map((a, i) => (
                  <Fragment key={a.id}>
                    {i === 6 && <Helper />}
                    <AstroCard astrologer={a} index={i} onBook={c.openBookSlot} onChat={FEATURE_LIVE_CHAT ? c.chat.startLiveChat : undefined}
                      profileHref={`/astrologers/${a.id}`} booking={c.bookingFor(a.id)} onJoin={startBookedChat} onViewBooking={c.openBookings} />
                  </Fragment>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="section-gap" style={{ background: "var(--peach)" }}>
        <div className="wrap">
          <Reveal as="h2" className="sec-title">How a <em>consultation</em> works</Reveal>
          <div className="how grid-stagger">
            {HOW.map(([t, d], i) => <Reveal key={t} index={i}><span className="n">{i + 1}</span><b>{t}</b><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="section-gap">
        <div className="wrap faq-wrap">
          <Reveal><h2 className="sec-title">Common <em>questions</em></h2><p className="muted">Still unsure? <Link className="link" to="/contact">Talk to our support team</Link></p></Reveal>
          <Reveal className="acc">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <div>{a}{i === FAQ.length - 1 && <> <Link className="link" to="/returns">Cancellation policy</Link></>}</div>
              </details>
            ))}
          </Reveal>
        </div>
      </section>

      <PastHistoryModal
        isOpen={c.history.isOpen}
        onClose={c.history.close}
        userHistorySessions={c.history.sessions}
        selectedHistorySession={c.history.selected}
        historySessionMessages={c.history.messages}
        onSelectSession={c.history.select}
        onAddToCart={c.addProductToCart}
        astrologers={c.astrologers}
      />
      <BookSlotModal astrologer={c.bookSlotFor} onClose={c.closeBookSlot} onBooked={c.reloadBookings} />
      <YourBookingsModal isOpen={c.showBookings} onClose={c.closeBookings} bookings={c.bookings} astrologers={c.astrologers} onStartChat={startBookedChat} />
      <ConsultChatModal
        session={c.chat.session}
        selectedAstrologer={c.chat.astrologer}
        messages={c.chat.messages}
        inputMessage={c.chat.input}
        isTyping={false}
        onInputChange={c.chat.setInput}
        onSendMessage={c.chat.send}
        onEndSession={c.chat.end}
        onClose={c.chat.close}
        onAddToCart={c.addProductToCart}
        localCartToast={c.cartToast}
        slotEndsAt={c.chat.slotEndsAt}
      />
    </div>
  );
}

function Helper() {
  return (
    <Reveal className="helper">
      <div><h3>Not sure who to <em>pick</em>?</h3><p>Tell us what's on your mind and we'll suggest the astrologers best suited to it.</p></div>
      <Link to="/#start" className="btn">Help me choose <span className="arr">→</span></Link>
    </Reveal>
  );
}
