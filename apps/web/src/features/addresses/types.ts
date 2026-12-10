export type AddressType = "Home" | "Office" | "Other";
export const ADDRESS_TYPES: AddressType[] = ["Home", "Office", "Other"];

/** A saved delivery address, as the UI uses it. */
export interface SavedAddress {
  id: string;
  name: string;
  phone: string;
  email: string;
  house: string;
  street: string;
  landmark: string;
  /** The whole address on one line (house, street, landmark). */
  line: string;
  city: string;
  state: string;
  pincode: string;
  type: AddressType;
  isDefault: boolean;
}

/** What a form sends to save an address. */
export interface AddressInput {
  name: string;
  phone: string;
  email?: string;
  house?: string;
  street?: string;
  landmark?: string;
  /** One-line address, for forms without separate house/street fields. */
  address?: string;
  city: string;
  state: string;
  pincode: string;
  type?: AddressType;
  isDefault?: boolean;
}
