// The delivery-address form (checkout and the account's address book): its
// fields, pre-filling, and the checks an address must pass before it can ship.
import { splitForEditing } from "./form";
import type { AddressInput, AddressType, SavedAddress } from "./types";

export interface AddressForm {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  pin: string;
  house: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  addressType: AddressType;
  isDefault: boolean;
  specialRequest: string;
}

export const emptyAddressForm: AddressForm = {
  firstName: "", lastName: "", phone: "", email: "", pin: "", house: "", street: "", landmark: "",
  city: "", state: "", addressType: "Home", isDefault: false, specialRequest: "",
};

const lastTen = (v: unknown) => {
  const d = String(v || "").replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
};

/** Contact details from the signed-in profile, without overwriting what's typed. */
export function prefillFromUser(form: AddressForm, user: any): AddressForm {
  const [first = "", ...rest] = String(user?.user_metadata?.full_name || "").trim().split(" ");
  return {
    ...form,
    phone: form.phone || lastTen(user?.user_metadata?.phone),
    email: form.email || user?.email || "",
    firstName: form.firstName || first,
    lastName: form.lastName || rest.join(" "),
  };
}

/** A saved address loaded into the form for editing. */
export function formFromSaved(saved: SavedAddress, form: AddressForm): AddressForm {
  const [first = "", ...rest] = saved.name.trim().split(" ");
  const { house, street } = splitForEditing(saved);
  return {
    ...form,
    firstName: first,
    lastName: rest.join(" "),
    phone: saved.phone || form.phone,
    email: saved.email || form.email,
    pin: saved.pincode,
    house,
    street,
    landmark: saved.landmark,
    city: saved.city,
    state: saved.state,
    addressType: saved.type,
    isDefault: saved.isDefault,
  };
}

export type AddressField = "firstName" | "phone" | "pin" | "house" | "city" | "state";

const REQUIRED: [AddressField, string, (f: AddressForm) => boolean][] = [
  ["firstName", "First Name", f => !!f.firstName.trim()],
  ["phone", "Mobile Phone Number", f => f.phone.replace(/\D/g, "").length >= 10],
  ["pin", "6-Digit PIN Code", f => f.pin.replace(/\D/g, "").length === 6],
  ["house", "House / Flat No.", f => !!f.house.trim()],
  ["city", "City", f => !!f.city.trim()],
  // Shiprocket needs a state, and an order without one can't be dispatched.
  ["state", "State", f => !!f.state.trim()],
];

/** The fields still missing, with a message listing them. */
export function validateAddressForm(form: AddressForm): { errors: Partial<Record<AddressField, true>>; message: string } {
  const missing = REQUIRED.filter(([, , ok]) => !ok(form));
  return {
    errors: Object.fromEntries(missing.map(([k]) => [k, true])),
    message: missing.length ? `Please fill in: ${missing.map(([, label]) => label).join(", ")}` : "",
  };
}

/** What the addresses API saves. `wasDefault` keeps a plain edit from touching the default flag. */
export function toAddressInput(form: AddressForm, wasDefault = false): AddressInput {
  return {
    name: `${form.firstName} ${form.lastName}`.trim(),
    phone: form.phone,
    email: form.email,
    house: form.house,
    street: form.street,
    landmark: form.landmark,
    city: form.city,
    state: form.state,
    pincode: form.pin,
    type: form.addressType,
    isDefault: form.isDefault ? true : wasDefault ? false : undefined,
  };
}

/** The checkout's name for the same form. */
export type CheckoutAddressForm = AddressForm;
