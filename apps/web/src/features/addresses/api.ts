// The only module that talks to the backend about saved addresses.
// The backend (/api/addresses) is the single source; nothing is cached in the
// browser or read from Supabase directly.
import { api } from "@ishavya/shared-api";
import { ADDRESS_TYPES, type AddressInput, type AddressType, type SavedAddress } from "./types";

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());

function toType(v: unknown): AddressType {
  const t = str(v).toLowerCase();
  return ADDRESS_TYPES.find((x) => x.toLowerCase() === t) ?? "Home";
}

/** Maps a row from the `addresses` table (older rows use different column names). */
export function toSavedAddress(row: any): SavedAddress {
  const house = str(row?.house);
  const street = str(row?.street);
  const landmark = str(row?.landmark);
  const line =
    str(row?.address) || str(row?.line1) || str(row?.address_line1) ||
    [house, street, landmark].filter(Boolean).join(", ");
  return {
    id: str(row?.id),
    name: str(row?.full_name) || str(row?.name),
    phone: str(row?.phone).replace(/\D/g, "").slice(-10),
    email: str(row?.email),
    house,
    street,
    landmark,
    line,
    city: str(row?.city),
    state: str(row?.state),
    pincode: str(row?.pincode) || str(row?.pin),
    type: toType(row?.address_type ?? row?.type),
    isDefault: row?.is_default === true,
  };
}

/** Request body for POST/PUT /api/addresses. */
export function toRequestBody(input: AddressInput) {
  const body: Record<string, unknown> = {
    name: str(input.name),
    phone: str(input.phone).replace(/\D/g, "").slice(-10),
    email: str(input.email) || undefined,
    house: str(input.house),
    street: str(input.street),
    landmark: str(input.landmark),
    city: str(input.city),
    state: str(input.state),
    pincode: str(input.pincode),
    address_type: input.type ?? "Home",
  };
  // Forms with a single address line send it as-is; split forms let the backend join the parts.
  if (str(input.address) && !str(input.house)) body.address = str(input.address);
  // Only sent when the form has the option, so older rows keep their flag.
  if (input.isDefault !== undefined) body.is_default = input.isDefault;
  return body;
}

export async function listAddresses(): Promise<SavedAddress[]> {
  const res = await api("/addresses");
  const rows = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
  return rows.map(toSavedAddress);
}

export async function createAddress(input: AddressInput): Promise<SavedAddress> {
  const res = await api("/addresses", { method: "POST", body: JSON.stringify(toRequestBody(input)) });
  return toSavedAddress(res?.data ?? res);
}

export async function updateAddress(id: string, input: AddressInput): Promise<SavedAddress> {
  const res = await api(`/addresses/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(input)),
  });
  return toSavedAddress(res?.data ?? res);
}

export async function deleteAddress(id: string): Promise<void> {
  await api(`/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });
}
