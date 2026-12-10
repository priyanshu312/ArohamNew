// Checkout step "Delivery address": saved addresses to pick from (with edit
// and delete), or the form for a new one.
import { useState } from "react";
import { AddressFields } from "@/components/site/AddressFields";
import type { CheckoutModel } from "@/features/checkout";

export function AddressSection({ co, step }: { co: CheckoutModel; step: number }) {
  const [deleteError, setDeleteError] = useState("");
  const { form } = co;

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
      {deleteError && <p className="form-err" role="alert">{deleteError}</p>}

      {co.showForm && (
        <div className="form-grid" id="addrForm">
          {co.editingId && <p className="full muted" style={{ fontSize: 14 }}>Editing a saved address.</p>}
          <AddressFields form={form} fieldErrors={co.fieldErrors} setField={co.setField} setPin={co.setPin} withNote />
          {co.formError && <p className="form-err full" role="alert">{co.formError}</p>}
          {co.addresses.length > 0 && <div className="field full"><button type="button" className="btn btn-light btn-sm" style={{ width: "max-content" }} onClick={co.cancelForm}>Use a saved address</button></div>}
        </div>
      )}
    </section>
  );
}
