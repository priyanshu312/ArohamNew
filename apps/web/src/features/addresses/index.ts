export { useAddresses, type UseAddresses } from "./useAddresses";
export { usePincodeLookup } from "./usePincodeLookup";
export { splitForEditing, toOrderAddress } from "./form";
export { addressKeys } from "./queries";
export { ADDRESS_TYPES, type AddressInput, type AddressType, type SavedAddress } from "./types";
export {
  emptyAddressForm, formFromSaved, prefillFromUser, toAddressInput, validateAddressForm,
  type AddressField, type AddressForm, type CheckoutAddressForm,
} from "./addressForm";
export { useAddressBook, type AddressBook } from "./useAddressBook";
