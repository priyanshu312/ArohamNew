// One-page checkout: contact and delivery address, coupon, payment method and
// "Pay", on a single screen. Built from the same pieces as the old
// shipping → payment steps (addresses API, delivery estimates, placeOrder).
import { useEffect, useState } from "react";
import { useAuth } from "@ishavya/shared-auth";
import { useCart } from "@ishavya/shared-state";
import { COD_FEE_RUPEES, COD_MAX_RUPEES, codAllowedFor } from "@ishavya/shared-config/payments";
import { useAddresses, toOrderAddress, type SavedAddress } from "@/features/addresses";
import { lookupPincode } from "@/lib/pincode";
import {
  emptyAddressForm, formFromSaved, prefillFromUser, toAddressInput, validateAddressForm,
  type AddressField, type CheckoutAddressForm,
} from "@/features/addresses";
import { checkoutSession } from "./session";
import { useDeliveryEstimates } from "./useDeliveryEstimates";
import { usePlaceOrder, type PayResult } from "./usePlaceOrder";
import type { PaymentMethod } from "./types";

export function useCheckout() {
  const { user } = useAuth();
  const cart = useCart();
  const { addresses, isLoading: addressesLoading, save, isSaving, remove } = useAddresses();
  const { estimates, requestEstimate, fallbackDate } = useDeliveryEstimates();
  const { placing, pay } = usePlaceOrder();

  // ---- Address ---------------------------------------------------------
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CheckoutAddressForm>(emptyAddressForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AddressField, true>>>({});
  const [formError, setFormError] = useState("");

  // When saved addresses first arrive: pick the default (listed first) and
  // show the list. Once only, so a refetch never overrides the customer's pick.
  const [initialised, setInitialised] = useState(false);
  useEffect(() => {
    if (initialised || addressesLoading) return;
    setInitialised(true);
    if (addresses.length > 0) { setSelectedId(addresses[0].id); setShowForm(false); }
  }, [addresses, addressesLoading, initialised]);

  useEffect(() => {
    addresses.forEach(a => { if (a.pincode) void requestEstimate(a.pincode); });
  }, [addresses, requestEstimate]);

  // Re-run only when the profile's contact details change, not on every new user object.
  const profileKey = `${user?.id}|${user?.email}|${user?.user_metadata?.full_name}|${user?.user_metadata?.phone}`;
  useEffect(() => { setForm(f => prefillFromUser(f, user)); }, [profileKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const setField = <K extends keyof CheckoutAddressForm>(key: K, value: CheckoutAddressForm[K]) => {
    setForm(f => ({ ...f, [key]: value }));
    setFieldErrors(e => ({ ...e, [key]: undefined }));
  };

  // PIN: digits only; at 6 digits fetch the delivery date and fill city/state.
  const setPin = async (raw: string) => {
    const pin = raw.replace(/\D/g, "").slice(0, 6);
    setField("pin", pin);
    if (pin.length !== 6) return;
    void requestEstimate(pin);
    const place = await lookupPincode(pin);
    if (place) setForm(f => ({ ...f, city: place.city || f.city, state: place.state || f.state }));
  };

  const selectAddress = (id: string) => { setSelectedId(id); setShowForm(false); setEditingId(null); };
  const addNewAddress = () => {
    setEditingId(null);
    setForm(f => prefillFromUser({ ...emptyAddressForm, specialRequest: f.specialRequest }, user));
    setShowForm(true);
  };
  const editAddress = (id: string) => {
    const saved = addresses.find(a => a.id === id);
    if (!saved) return;
    setEditingId(id);
    setForm(f => formFromSaved(saved, f));
    setShowForm(true);
  };
  const cancelForm = () => { if (addresses.length) { setShowForm(false); setEditingId(null); setFormError(""); } };

  const deleteAddress = async (id: string): Promise<string | null> => {
    try {
      await remove(id);
      if (selectedId === id) setSelectedId(null);
      if (addresses.length <= 1) setShowForm(true);
      return null;
    } catch (e: any) {
      return e?.message || "We couldn't delete this address. Please try again.";
    }
  };

  /** Saves the form's address; returns it, or null with the reason on screen. */
  const saveFormAddress = async (): Promise<SavedAddress | null> => {
    const { errors, message } = validateAddressForm(form);
    setFieldErrors(errors);
    setFormError(message);
    if (message) return null;
    const wasDefault = editingId ? !!addresses.find(a => a.id === editingId)?.isDefault : false;
    try {
      const saved = await save(toAddressInput(form, wasDefault), editingId);
      setEditingId(null);
      setSelectedId(saved.id);
      setShowForm(false);
      return saved;
    } catch (e: any) {
      setFormError(e?.message || "We couldn't save this address. Please try again.");
      return null;
    }
  };

  const deliveryFor = (pincode: string) => {
    const est = estimates[String(pincode || "").replace(/\D/g, "").slice(0, 6)];
    return { date: est?.deliveryDate || fallbackDate, courier: est?.courier || "" };
  };

  // ---- Coupon ------------------------------------------------------------
  const [couponInput, setCouponInput] = useState("");
  const [couponMessage, setCouponMessage] = useState<{ success: boolean; message: string } | null>(null);
  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await cart.applyCoupon(couponInput);
    setCouponMessage(res);
    if (res.success) setCouponInput("");
  };
  const removeCoupon = () => { cart.removeCoupon(); setCouponMessage(null); };

  // ---- Pay ----------------------------------------------------------------
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("online");
  // COD: only up to the limit (after coupon), and it adds a small fee.
  const codAvailable = codAllowedFor(cart.total);
  useEffect(() => {
    if (!codAvailable && paymentMethod === "cod") setPaymentMethod("online");
  }, [codAvailable, paymentMethod]);
  const codFee = paymentMethod === "cod" ? COD_FEE_RUPEES : 0;

  /** Uses the selected address (saving a new one first), then pays. */
  const placeOrder = async (): Promise<PayResult | null> => {
    let address: SavedAddress | null | undefined =
      !showForm ? addresses.find(a => a.id === selectedId) || addresses[0] : null;
    if (!address) address = await saveFormAddress();
    if (!address) return null;

    const delivery = deliveryFor(address.pincode);
    checkoutSession.setAddress({
      ...toOrderAddress(address),
      courier: delivery.courier,
      deliveryDate: delivery.date,
      specialRequest: form.specialRequest,
    });
    const result = await pay(paymentMethod);
    if (result.outcome.status === "coupon-rejected") {
      setCouponMessage({ success: false, message: result.outcome.message });
    }
    return result;
  };

  return {
    // Cart summary
    items: cart.items,
    cartReady: cart.cartReady,
    subtotal: cart.subtotal,
    discount: cart.discount,
    total: cart.total,
    /** What the customer pays: the cart total plus the COD fee when COD is picked. */
    payTotal: cart.total + codFee,
    codFee,
    codAvailable,
    codFeeRupees: COD_FEE_RUPEES,
    codMaxRupees: COD_MAX_RUPEES,
    // Addresses
    addresses,
    addressesLoading,
    selectedId,
    selectAddress,
    showForm,
    editingId,
    addNewAddress,
    editAddress,
    cancelForm,
    deleteAddress,
    form,
    setField,
    setPin,
    fieldErrors,
    formError,
    isSavingAddress: isSaving,
    deliveryFor,
    // Coupon
    appliedCoupon: cart.appliedCoupon,
    couponInput,
    setCouponInput,
    couponMessage,
    applyCoupon,
    removeCoupon,
    // Payment
    paymentMethod,
    setPaymentMethod,
    placing: placing || isSaving,
    placeOrder,
  };
}

export type CheckoutModel = ReturnType<typeof useCheckout>;
