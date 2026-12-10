// The delivery-address fields in the agency form grid. Shared by checkout and
// the account's address book; the caller owns the form state.
import { INDIA_STATES } from "@ishavya/shared-config/data";
import { ADDRESS_TYPES, type AddressField, type AddressForm } from "@/features/addresses";

export function AddressFields({ form, fieldErrors, setField, setPin, withNote = false }: {
  form: AddressForm;
  fieldErrors: Partial<Record<AddressField, true>>;
  setField: <K extends keyof AddressForm>(key: K, value: AddressForm[K]) => void;
  setPin: (raw: string) => void;
  /** The courier note only makes sense at checkout. */
  withNote?: boolean;
}) {
  const invalid = (k: AddressField) => (fieldErrors[k] ? { "aria-invalid": true } : {});
  return (
    <>
      <div className="field">
        <label htmlFor="aFirst">First name</label>
        <input className="input" id="aFirst" autoComplete="given-name" value={form.firstName} onChange={e => setField("firstName", e.target.value)} {...invalid("firstName")} />
      </div>
      <div className="field">
        <label htmlFor="aLast">Last name <small>(optional)</small></label>
        <input className="input" id="aLast" autoComplete="family-name" value={form.lastName} onChange={e => setField("lastName", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aPhone">Mobile number <small>(WhatsApp)</small></label>
        <input className="input" id="aPhone" inputMode="tel" autoComplete="tel" maxLength={10} placeholder="10-digit number"
          value={form.phone} onChange={e => setField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} {...invalid("phone")} />
      </div>
      <div className="field">
        <label htmlFor="aEmail">Email <small>(for your invoice)</small></label>
        <input className="input" id="aEmail" type="email" autoComplete="email" value={form.email} onChange={e => setField("email", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aPin">Pincode</label>
        <input className="input" id="aPin" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.pin} onChange={e => setPin(e.target.value)} {...invalid("pin")} />
      </div>
      <div className="field">
        <label htmlFor="aHouse">House / flat no.</label>
        <input className="input" id="aHouse" value={form.house} onChange={e => setField("house", e.target.value)} {...invalid("house")} />
      </div>
      <div className="field full">
        <label htmlFor="aStreet">Street and area <small>(optional)</small></label>
        <input className="input" id="aStreet" autoComplete="street-address" value={form.street} onChange={e => setField("street", e.target.value)} />
      </div>
      <div className="field full">
        <label htmlFor="aLandmark">Landmark <small>(optional)</small></label>
        <input className="input" id="aLandmark" value={form.landmark} onChange={e => setField("landmark", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aCity">City</label>
        <input className="input" id="aCity" autoComplete="address-level2" value={form.city} onChange={e => setField("city", e.target.value)} {...invalid("city")} />
      </div>
      <div className="field">
        <label htmlFor="aState">State</label>
        <select id="aState" value={form.state} onChange={e => setField("state", e.target.value)} {...invalid("state")}>
          <option value="">Select state</option>
          {INDIA_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          {form.state && !INDIA_STATES.includes(form.state) && <option value={form.state}>{form.state}</option>}
        </select>
      </div>
      <div className="field full">
        <label>Save this address as</label>
        <div className="lbl-chips">
          {ADDRESS_TYPES.map(t => (
            <button key={t} type="button" className={form.addressType === t ? "on" : ""} aria-pressed={form.addressType === t} onClick={() => setField("addressType", t)}>{t}</button>
          ))}
        </div>
      </div>
      <label className="ck full" style={{ fontSize: 14, color: "var(--ink-2)" }}>
        <input type="checkbox" checked={form.isDefault} onChange={e => setField("isDefault", e.target.checked)} /> Make this my default address
      </label>
      {withNote && (
        <div className="field full">
          <label htmlFor="aNote">Delivery note <small>(optional)</small></label>
          <input className="input" id="aNote" placeholder="Anything the courier should know" value={form.specialRequest} onChange={e => setField("specialRequest", e.target.value)} />
        </div>
      )}
    </>
  );
}
