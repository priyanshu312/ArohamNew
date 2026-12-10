// The account's address book: the saved list, one add/edit form, delete with
// a confirmation, and "make default". Same form model and checks as checkout.
import { useState } from "react";
import { useAuth } from "@ishavya/shared-auth";
import { lookupPincode } from "@/lib/pincode";
import { useAddresses } from "./useAddresses";
import {
  emptyAddressForm, formFromSaved, prefillFromUser, toAddressInput, validateAddressForm,
  type AddressField, type AddressForm,
} from "./addressForm";
import type { SavedAddress } from "./types";

const message = (e: any, fallback: string) => {
  const raw = String(e?.message || "");
  if (!raw || /failed to fetch|networkerror|load failed|network request failed/i.test(raw)) {
    return "We couldn't reach our server, so nothing has changed. Check your connection and try again.";
  }
  return raw || fallback;
};

export function useAddressBook() {
  const { user } = useAuth();
  const { addresses, isLoading, loadError, save, isSaving, remove } = useAddresses();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressForm>(emptyAddressForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AddressField, true>>>({});
  const [formError, setFormError] = useState("");

  const [deleting, setDeleting] = useState<SavedAddress | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [rowError, setRowError] = useState("");

  const setField = <K extends keyof AddressForm>(key: K, value: AddressForm[K]) => {
    setForm(f => ({ ...f, [key]: value }));
    setFieldErrors(e => ({ ...e, [key]: undefined }));
  };

  // PIN: digits only; at 6 digits fill in city and state.
  const setPin = async (raw: string) => {
    const pin = raw.replace(/\D/g, "").slice(0, 6);
    setField("pin", pin);
    if (pin.length !== 6) return;
    const place = await lookupPincode(pin);
    if (place) setForm(f => ({ ...f, city: place.city || f.city, state: place.state || f.state }));
  };

  const startNew = () => {
    setEditingId(null);
    setForm(prefillFromUser(emptyAddressForm, user));
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const startEdit = (id: string) => {
    const saved = addresses.find(a => a.id === id);
    if (!saved) return;
    setEditingId(id);
    setForm(formFromSaved(saved, emptyAddressForm));
    setFieldErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const cancelForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError("");
  };

  /** Saves the form; it only closes once the server has the address. */
  const submit = async () => {
    const { errors, message: missing } = validateAddressForm(form);
    setFieldErrors(errors);
    setFormError(missing);
    if (missing) return false;
    const wasDefault = editingId ? !!addresses.find(a => a.id === editingId)?.isDefault : false;
    try {
      await save(toAddressInput(form, wasDefault), editingId);
      cancelForm();
      return true;
    } catch (e) {
      setFormError(message(e, "We couldn't save this address. Please try again."));
      return false;
    }
  };

  const makeDefault = async (id: string) => {
    const saved = addresses.find(a => a.id === id);
    if (!saved || saved.isDefault) return;
    setRowError("");
    try {
      await save({ ...toAddressInput(formFromSaved(saved, emptyAddressForm)), isDefault: true }, id);
    } catch (e) {
      setRowError(message(e, "We couldn't update your default address. Please try again."));
    }
  };

  const askDelete = (id: string) => {
    setDeleting(addresses.find(a => a.id === id) || null);
    setDeleteError("");
  };
  const cancelDelete = () => { if (!deleteBusy) setDeleting(null); };
  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      // The row only leaves the screen once the server has deleted it.
      await remove(deleting.id);
      if (editingId === deleting.id) cancelForm();
      setDeleting(null);
    } catch (e) {
      setDeleteError(message(e, "We couldn't remove this address. Please try again."));
    } finally {
      setDeleteBusy(false);
    }
  };

  return {
    addresses, isLoading, loadError, isSaving, rowError,
    formOpen, editingId, form, fieldErrors, formError,
    setField, setPin, startNew, startEdit, cancelForm, submit, makeDefault,
    deleting, deleteBusy, deleteError, askDelete, cancelDelete, confirmDelete,
  };
}

export type AddressBook = ReturnType<typeof useAddressBook>;
