// Checkout step "Delivery address": saved addresses to pick from (with edit
// and delete), or the form for a new one.
import { useState } from "react";
import { INDIA_STATES } from "@ishavya/shared-config/data";
import type { AddressType } from "@/features/addresses";
import type { CheckoutModel } from "@/features/checkout";

const TYPES: AddressType[] = ["Home", "Office", "Other"];

export function AddressSection({ co, step }: { co: CheckoutModel; step: number }) {
  const [deleteError, setDeleteError] = useState("");
  const { form, fieldErrors: err } = co;
  const invalid = (k: keyof typeof err) => (err[k] ? { "aria-invalid": true } : {});

  return (
    <section className="co-sec" aria-labelledby="addr-h">
      <h3 id="addr-h"><i>{step}</i>Delivery address</h3>

      {co.addressesLoading && !co.addresses.length && <p className="muted">Loading your saved addresses…</p>}

      {co.addresses.length > 0 && (
        <div className="addr-list opt-cards" role="radiogroup" aria-label="Choose a delivery address">
          {co.addresses.map(a => {
            const on = !co.showForm && co.selectedId === a.id;
            const eta = co.deliveryFor(a.pincode);
            return (
              <label key={a.id} className={on ? "opt on" : "opt"}>
                <input type="radio" name="addr" checked={on} onChange={() => co.selectAddress(a.id)} />
                <span className="dot" />
                <div>
                  <span className="tag">{a.type}{a.isDefault ? " · Default" : ""}</span>
                  <b>{a.name}{a.phone ? ` · ${a.phone}` : ""}</b>
                  <small>{a.line}, {a.city}, {a.state} {a.pincode}</small>
                  {on && eta.date && <small className="ok">Arrives by {eta.date}</small>}
                </div>
                <span style={{ position: "absolute", right: 14, top: 12, display: "flex", gap: 10 }}>
                  <button type="button" className="rm" style={{ position: "static" }} onClick={e => { e.preventDefault(); co.editAddress(a.id); }}>Edit</button>
                  <button type="button" className="rm" style={{ position: "static" }} aria-label={`Delete address ${a.line}`}
                    onClick={async e => { e.preventDefault(); setDeleteError((await co.deleteAddress(a.id)) || ""); }}>Delete</button>
                </span>
              </label>
            );
          })}
          <label className={co.showForm && !co.editingId ? "opt new on" : "opt new"}>
            <input type="radio" name="addr" checked={co.showForm && !co.editingId} onChange={co.addNewAddress} />
            <span className="dot" />
            <div><b>Add a new address</b></div>
          </label>
        </div>
      )}
      {deleteError && <p className="rv-err" role="alert">{deleteError}</p>}

      {co.showForm && (
        <div className="form-grid" id="addrForm">
          {co.editingId && <p className="full muted" style={{ fontSize: 14 }}>Editing a saved address.</p>}
          <div className="field">
            <label htmlFor="aFirst">First name</label>
            <input className="input" id="aFirst" autoComplete="given-name" value={form.firstName} onChange={e => co.setField("firstName", e.target.value)} {...invalid("firstName")} />
          </div>
          <div className="field">
            <label htmlFor="aLast">Last name <small>(optional)</small></label>
            <input className="input" id="aLast" autoComplete="family-name" value={form.lastName} onChange={e => co.setField("lastName", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="aPhone">Mobile number <small>(WhatsApp)</small></label>
            <input className="input" id="aPhone" inputMode="tel" autoComplete="tel" maxLength={10} placeholder="10-digit number"
              value={form.phone} onChange={e => co.setField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} {...invalid("phone")} />
          </div>
          <div className="field">
            <label htmlFor="aEmail">Email <small>(for your invoice)</small></label>
            <input className="input" id="aEmail" type="email" autoComplete="email" value={form.email} onChange={e => co.setField("email", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="aPin">Pincode</label>
            <input className="input" id="aPin" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.pin} onChange={e => co.setPin(e.target.value)} {...invalid("pin")} />
          </div>
          <div className="field">
            <label htmlFor="aHouse">House / flat no.</label>
            <input className="input" id="aHouse" value={form.house} onChange={e => co.setField("house", e.target.value)} {...invalid("house")} />
          </div>
          <div className="field full">
            <label htmlFor="aStreet">Street and area <small>(optional)</small></label>
            <input className="input" id="aStreet" autoComplete="street-address" value={form.street} onChange={e => co.setField("street", e.target.value)} />
          </div>
          <div className="field full">
            <label htmlFor="aLandmark">Landmark <small>(optional)</small></label>
            <input className="input" id="aLandmark" value={form.landmark} onChange={e => co.setField("landmark", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="aCity">City</label>
            <input className="input" id="aCity" autoComplete="address-level2" value={form.city} onChange={e => co.setField("city", e.target.value)} {...invalid("city")} />
          </div>
          <div className="field">
            <label htmlFor="aState">State</label>
            <select id="aState" value={form.state} onChange={e => co.setField("state", e.target.value)} {...invalid("state")}>
              <option value="">Select state</option>
              {INDIA_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              {form.state && !INDIA_STATES.includes(form.state) && <option value={form.state}>{form.state}</option>}
            </select>
          </div>
          <div className="field full">
            <label>Save this address as</label>
            <div className="lbl-chips">
              {TYPES.map(t => (
                <button key={t} type="button" className={form.addressType === t ? "on" : ""} aria-pressed={form.addressType === t} onClick={() => co.setField("addressType", t)}>{t}</button>
              ))}
            </div>
          </div>
          <label className="ck full" style={{ fontSize: 14, color: "var(--ink-2)" }}>
            <input type="checkbox" checked={form.isDefault} onChange={e => co.setField("isDefault", e.target.checked)} /> Make this my default address
          </label>
          <div className="field full">
            <label htmlFor="aNote">Delivery note <small>(optional)</small></label>
            <input className="input" id="aNote" placeholder="Anything the courier should know" value={form.specialRequest} onChange={e => co.setField("specialRequest", e.target.value)} />
          </div>
          {co.formError && <p className="rv-err full" role="alert">{co.formError}</p>}
          {co.addresses.length > 0 && <div className="field full"><button type="button" className="btn btn-light btn-sm" style={{ width: "max-content" }} onClick={co.cancelForm}>Use a saved address</button></div>}
        </div>
      )}
    </section>
  );
}
