// My account, from the agency's account page: greeting, four stat tiles and
// tabs. Consultations are booked slots; Pujas and the wallet are not part of
// launch, and saved addresses get their own tab. All logic lives in hooks.
import { Link, useSearchParams } from "react-router";
import { useWishlist } from "@ishavya/shared-state";
import { useProfileEditor, type ProfileEditor } from "@/features/account";
import { useOrderList, ORDER_STAGES, type OrderList } from "@/features/orders";
import { useAddressBook, type AddressBook } from "@/features/addresses";
import { mmss, useMyConsultations, type ConsultationRow } from "@/features/consult";
import { ProductCard } from "@/components/site/ProductCard";
import { AddressFields } from "@/components/site/AddressFields";
import { ConfirmModal } from "@/components/site/ConfirmModal";
import { inr } from "@/components/site/format";
import "@/styles/agency/pages/account.css";
import { useSeo, PRIVATE_PAGES } from "@/seo";

const TABS = [
  { id: "consults", label: "Consultations" },
  { id: "orders", label: "Orders" },
  { id: "favs", label: "Favourites" },
  { id: "addresses", label: "Addresses" },
  { id: "profile", label: "Profile" },
] as const;
type Tab = (typeof TABS)[number]["id"];
const isTab = (v: string | null): v is Tab => TABS.some(t => t.id === v);

export function AccountPage() {
  useSeo(PRIVATE_PAGES.account);
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab: Tab = isTab(raw) ? raw : "consults";
  const show = (t: Tab) => setParams(p => { const n = new URLSearchParams(p); n.set("tab", t); return n; }, { replace: true });

  const profile = useProfileEditor();
  const orders = useOrderList();
  const book = useAddressBook();
  const consults = useMyConsultations();
  const { wishlist } = useWishlist();

  const stats: [Tab, string | number, string][] = [
    ["consults", consults.rows.length, consults.rows.length === 1 ? "consultation" : "consultations"],
    ["orders", orders.cards.length, orders.cards.length === 1 ? "order" : "orders"],
    ["favs", wishlist.length, wishlist.length === 1 ? "favourite" : "favourites"],
    ["addresses", book.addresses.length, book.addresses.length === 1 ? "saved address" : "saved addresses"],
  ];

  return (
    <div className="ish pg-account">
      <div className="wrap" style={{ paddingBottom: 100 }}>
        <nav className="crumbs" aria-label="Breadcrumb" style={{ paddingTop: 36 }}>
          <Link to="/">Home</Link><span>My account</span>
        </nav>
        <div className="acc-head">
          <div className="who">
            <span className="avatar" aria-hidden="true">{profile.initial}</span>
            <h1 className="page-title">Namaste{profile.firstName ? <>, <em>{profile.firstName}</em></> : ""}</h1>
          </div>
          <Link to="/consult" className="btn btn-light btn-sm">Book a consultation</Link>
        </div>

        <div className="acc-stats">
          {stats.map(([t, n, label]) => (
            <a key={t} href={`?tab=${t}`} onClick={e => { e.preventDefault(); show(t); }}>
              <b>{n}</b><span>{label}</span>
            </a>
          ))}
        </div>

        <div className="utabs" role="tablist">
          {TABS.map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => show(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel">
          {tab === "consults" && <Consultations rows={consults.rows} />}
          {tab === "orders" && <Orders o={orders} />}
          {tab === "favs" && <Favourites items={wishlist} />}
          {tab === "addresses" && <Addresses b={book} />}
          {tab === "profile" && <Profile p={profile} />}
        </div>
      </div>
    </div>
  );
}

function Empty({ title, text, action, to }: { title: string; text?: string; action: string; to: string }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {text && <p className="muted">{text}</p>}
      <Link to={to} className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>{action}</Link>
    </div>
  );
}

function Consultations({ rows }: { rows: ConsultationRow[] }) {
  if (!rows.length) return <Empty title="No consultations yet" action="Book a slot with an astrologer" to="/consult" />;
  return (
    <>
      {rows.map(r => (
        <div key={r.id} className="rowcard">
          {r.avatar ? <img className="round" src={r.avatar} alt="" /> : <span className="avatar" aria-hidden="true">{r.astrologerName.charAt(0)}</span>}
          <div><b>{r.astrologerName}</b><small>Chat consultation · {r.when}</small></div>
          <div className="r">
            {r.state === "live" && <span className="pill ok">Happening now</span>}
            {r.state === "upcoming" && <span className="pill">{r.startsInMs != null ? `Starts in ${mmss(r.startsInMs)}` : "Upcoming"}</span>}
            {r.state === "done" && <span className="pill">Completed</span>}
            {r.state !== "done" && <Link to="/consult?bookings=1" className="btn btn-light btn-sm">{r.state === "live" ? (r.chatOngoing ? "Continue chat" : "Chat now") : "View booking"}</Link>}
          </div>
        </div>
      ))}
    </>
  );
}

function Orders({ o }: { o: OrderList }) {
  if (o.isLoading) return <p className="muted">Loading your orders…</p>;
  if (o.loadError) return <p className="form-err" role="alert">We couldn't load your orders. Please refresh the page to try again.</p>;
  if (!o.cards.length) return <Empty title="No orders yet" action="Visit the shop" to="/shop" />;
  return (
    <>
      {o.cards.map(c => (
        <div key={c.id} className="order">
          <div className="order-h">
            <span><b>Order {c.number}</b> · {c.date}{c.cod && " · Cash on delivery"}</span>
            <b>{inr(c.total)}</b>
          </div>
          {c.items.map(it => (
            <div key={it.key} className="mini-line">
              {it.thumb ? <img src={it.thumb} alt="" /> : <span aria-hidden="true" />}
              <div><b>{it.name}{it.qty > 1 ? ` × ${it.qty}` : ""}</b><small>{inr(it.lineTotal)}</small></div>
              <div style={{ display: "flex", gap: 12, fontSize: 13 }}>
                {it.reviewHref && <Link to={it.reviewHref} className="link">Review</Link>}
                {it.productHref && <Link to={it.productHref} className="link">Buy again</Link>}
              </div>
            </div>
          ))}
          {c.cancelled
            ? <p className="muted" style={{ marginTop: 12, fontWeight: 600 }}>Cancelled</p>
            : <div className="track">{ORDER_STAGES.map((s, k) => <div key={s} className={k <= c.stage ? "ok" : ""}>{s}</div>)}</div>}
          {c.canCancel && (
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button type="button" className="btn btn-light btn-sm" onClick={() => o.askCancel(c.id)}>Cancel order</button>
            </div>
          )}
        </div>
      ))}
      {o.cancelling && o.cancelState === "done" ? (
        <ConfirmModal open title="Order cancelled" confirmLabel="Done" busyLabel="" busy={false} cancelLabel="Close"
          onConfirm={o.closeCancel} onClose={o.closeCancel}>
          <p className="muted">{o.cancelling.cod
            ? "We've cancelled it. It was cash on delivery, so there's nothing to pay or refund."
            : "We've cancelled it. Your refund has started and usually reaches your account in 5–7 working days."}</p>
        </ConfirmModal>
      ) : (
        <ConfirmModal open={!!o.cancelling} title="Cancel this order?" confirmLabel="Yes, cancel" busyLabel="Cancelling…"
          busy={o.cancelState === "working"} error={o.cancelState === "error" ? o.cancelError : ""}
          onConfirm={o.confirmCancel} onClose={o.closeCancel}>
          {o.cancelling && <p className="muted"><b>{o.cancelling.title}</b> · Order {o.cancelling.number} · {inr(o.cancelling.total)}. This can't be undone.</p>}
        </ConfirmModal>
      )}
    </>
  );
}

function Favourites({ items }: { items: any[] }) {
  if (!items.length) {
    return (
      <div className="fav-empty">
        <b>No favourites yet</b>Tap the heart on any product to keep it here for later.<br />
        <Link to="/shop" className="btn btn-primary">Browse the shop <span className="arr">→</span></Link>
      </div>
    );
  }
  return <div className="products">{items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>;
}

function Addresses({ b }: { b: AddressBook }) {
  const submit = (e: React.FormEvent) => { e.preventDefault(); void b.submit(); };
  return (
    <div style={{ maxWidth: 820 }}>
      {b.isLoading && !b.addresses.length && <p className="muted">Loading your saved addresses…</p>}
      {b.loadError && <p className="form-err" role="alert">We couldn't load your addresses. Please refresh the page to try again.</p>}
      {b.rowError && <p className="form-err" role="alert">{b.rowError}</p>}
      {b.addresses.map(a => (
        <div key={a.id} className="rowcard" style={{ gridTemplateColumns: "1fr auto" }}>
          <div>
            <b>{a.name} <span className="pill" style={{ marginLeft: 6 }}>{a.type}</span>{a.isDefault && <span className="pill ok" style={{ marginLeft: 6 }}>Default</span>}</b>
            <small>{[a.line || [a.house, a.street, a.landmark].filter(Boolean).join(", "), a.city, a.state, a.pincode].filter(Boolean).join(", ")}{a.phone ? ` · +91 ${a.phone}` : ""}</small>
          </div>
          <div className="r" style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end" }}>
            {!a.isDefault && <button type="button" className="btn btn-light btn-sm" onClick={() => void b.makeDefault(a.id)} disabled={b.isSaving}>Make default</button>}
            <button type="button" className="btn btn-light btn-sm" onClick={() => b.startEdit(a.id)}>Edit</button>
            <button type="button" className="btn btn-light btn-sm" onClick={() => b.askDelete(a.id)}>Delete</button>
          </div>
        </div>
      ))}
      {!b.formOpen && (
        <button type="button" className="btn btn-dark" style={{ marginTop: 10 }} onClick={b.startNew}>+ Add a new address</button>
      )}
      {b.formOpen && (
        <form className="card" style={{ marginTop: 16 }} onSubmit={submit} noValidate aria-label={b.editingId ? "Edit address" : "New address"}>
          <span className="card-title">{b.editingId ? "Edit address" : "New address"}</span>
          <div className="form-grid">
            <AddressFields form={b.form} fieldErrors={b.fieldErrors} setField={b.setField} setPin={b.setPin} />
            {b.formError && <p className="form-err full" role="alert">{b.formError}</p>}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button className="btn btn-dark" disabled={b.isSaving}>{b.isSaving ? "Saving…" : "Save address"}</button>
            <button type="button" className="btn btn-light" onClick={b.cancelForm}>Cancel</button>
          </div>
        </form>
      )}
      <ConfirmModal open={!!b.deleting} title="Delete this address?" confirmLabel="Yes, delete" busyLabel="Deleting…"
        busy={b.deleteBusy} error={b.deleteError} onConfirm={b.confirmDelete} onClose={b.cancelDelete}>
        {b.deleting && <p className="muted"><b>{b.deleting.name}</b>, {[b.deleting.line || b.deleting.house, b.deleting.city, b.deleting.pincode].filter(Boolean).join(", ")}</p>}
      </ConfirmModal>
    </div>
  );
}

function Profile({ p }: { p: ProfileEditor }) {
  const submit = (e: React.FormEvent) => { e.preventDefault(); void p.submit(); };
  if (p.editing) {
    const err = (k: string) => (p.errors[k] ? { "aria-invalid": true } : {});
    return (
      <form className="card" style={{ maxWidth: 720 }} onSubmit={submit} noValidate>
        <span className="card-title">Edit profile</span>
        <p className="muted" style={{ fontSize: 14, margin: "-6px 0 18px" }}>Birth details are shared with an astrologer only when you book a session.</p>
        <div className="form-grid">
          <div className="field full"><label htmlFor="pName">Name</label>
            <input className="input" id="pName" autoComplete="name" value={p.form.fullName} onChange={e => p.setField("fullName", e.target.value)} /></div>
          <div className="field"><label htmlFor="pEmail">Email</label>
            <input className="input" id="pEmail" value={p.form.email} readOnly aria-describedby="pEmailHint" />
            <span className="hint" id="pEmailHint">Your login email can't be changed here.</span></div>
          <div className="field"><label htmlFor="pPhone">Mobile <small>(optional)</small></label>
            <input className="input" id="pPhone" inputMode="tel" maxLength={10} value={p.form.phone} onChange={e => p.setField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} {...err("phone")} />
            {p.errors.phone && <span className="hint" style={{ color: "var(--maroon)" }}>{p.errors.phone}</span>}</div>
          <div className="field"><label htmlFor="pDob">Date of birth</label>
            <input className="input" id="pDob" type="date" value={p.form.dob} onChange={e => p.setField("dob", e.target.value)} {...err("dob")} />
            {p.errors.dob && <span className="hint" style={{ color: "var(--maroon)" }}>{p.errors.dob}</span>}</div>
          <div className="field"><label htmlFor="pPob">Place of birth</label>
            <input className="input" id="pPob" value={p.form.pobCity} onChange={e => p.setField("pobCity", e.target.value)} /></div>
          <div className="field"><label htmlFor="pGender">Gender</label>
            <select id="pGender" value={p.form.gender} onChange={e => p.setField("gender", e.target.value)}>
              <option value="">Prefer not to say</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
            </select></div>
          {p.saveError && <p className="form-err full" role="alert">{p.saveError}</p>}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button className="btn btn-dark" disabled={p.isSaving}>{p.isSaving ? "Saving…" : "Save details"}</button>
          <button type="button" className="btn btn-light" onClick={p.cancelEdit}>Cancel</button>
        </div>
      </form>
    );
  }
  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <span className="card-title">Profile</span>
      {p.justSaved && <p className="note" role="status" style={{ marginBottom: 14 }}>Your details are saved.</p>}
      {p.isLoading ? <p className="muted">Loading…</p> : (
        <div className="kv">{p.details.flatMap(d => [<div key={d.label}>{d.label}</div>, <div key={d.label + "v"}>{d.value}</div>])}</div>
      )}
      <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-dark" onClick={p.startEdit}>Edit details</button>
        <button type="button" className="btn btn-light" onClick={p.logout}>Log out</button>
        <Link to="/contact" className="btn btn-light">Help &amp; support</Link>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 20 }}>
        Want your data deleted? Write to us from <Link to="/contact" style={{ textDecoration: "underline" }}>Help &amp; contact</Link> and we'll erase it within 30 days.
      </p>
    </div>
  );
}
