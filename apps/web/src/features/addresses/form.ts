// Pure helpers shared by every address form (checkout and account).
import type { SavedAddress } from "./types";

/**
 * Splits a saved address back into house / street for an edit form.
 * Older rows only have the combined line, so its first part becomes the house.
 */
export function splitForEditing(addr: Pick<SavedAddress, "house" | "street" | "line">) {
  let house = addr.house.trim();
  let street = addr.street.trim();
  if (!house && addr.line) house = addr.line.trim();
  if (house.includes(",")) {
    const parts = house.split(",");
    house = parts[0].trim();
    if (!street) street = parts.slice(1).join(",").trim();
  }
  return { house, street };
}

/**
 * The address object an order carries (orders.shipping_address).
 * It keeps every field name the backend, Shiprocket, emails and the admin
 * portal read today, so placing an order works exactly as before.
 */
export function toOrderAddress(addr: SavedAddress) {
  return {
    id: addr.id,
    name: addr.name,
    full_name: addr.name,
    phone: addr.phone,
    email: addr.email,
    house: addr.house,
    street: addr.street,
    landmark: addr.landmark,
    address: addr.line,
    line1: addr.line,
    address_line1: addr.line,
    city: addr.city,
    state: addr.state,
    pincode: addr.pincode,
    pin: addr.pincode,
    address_type: addr.type,
    is_default: addr.isDefault,
  };
}
