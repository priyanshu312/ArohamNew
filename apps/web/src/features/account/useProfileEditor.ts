// The account's profile card: what is saved, an edit form, and saving it.
// The form follows the saved profile until the customer starts editing.
import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@ishavya/shared-auth";
import { useProfile } from "./useProfile";
import { profileToForm, validateProfileForm, type ProfileForm } from "./profileForm";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function useProfileEditor() {
  const { user, logout: signOut } = useAuth();
  const navigate = useNavigate();
  // Leave the account page first, or the login guard would bounce to /auth.
  const logout = () => { navigate("/", { replace: true }); signOut(); };
  const { profile, isLoading, loadError, save, isSaving } = useProfile();

  const saved = profileToForm(profile, user);
  const [draft, setDraft] = useState<ProfileForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [justSaved, setJustSaved] = useState(false);

  const editing = draft !== null;
  const form = draft ?? saved;

  const startEdit = () => { setDraft(saved); setErrors({}); setSaveError(""); setJustSaved(false); };
  const cancelEdit = () => { setDraft(null); setErrors({}); setSaveError(""); };
  const setField = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setDraft(d => ({ ...(d ?? saved), [key]: value }));
    setErrors(e => { const { [key]: _gone, ...rest } = e; return rest; });
  };

  const submit = async () => {
    if (!draft) return false;
    const errs = validateProfileForm(draft);
    setErrors(errs);
    if (Object.keys(errs).length) return false;
    setSaveError("");
    try {
      // "Saved" only once the database has the change.
      await save(draft);
      setDraft(null);
      setJustSaved(true);
      return true;
    } catch (e: any) {
      const raw = String(e?.message || "");
      setSaveError(!raw || /failed to fetch|networkerror|load failed/i.test(raw)
        ? "We couldn't reach our server, so nothing has changed. Check your connection and try again."
        : raw);
      return false;
    }
  };

  const firstName = (saved.fullName || "").trim().split(/\s+/)[0] || "";
  const details: { label: string; value: string }[] = [
    { label: "Name", value: saved.fullName || "—" },
    { label: "Email", value: saved.email || "—" },
    { label: "Mobile", value: saved.phone ? `+91 ${saved.phone}` : "—" },
    { label: "Gender", value: saved.gender || "—" },
    { label: "Date of birth", value: saved.dob ? fmtDate(saved.dob) : "—" },
    { label: "Place of birth", value: saved.pobCity || "—" },
  ];

  return {
    isLoading, loadError, isSaving, editing, form, errors, saveError, justSaved,
    firstName, initial: (firstName || saved.email || "?").charAt(0).toUpperCase(), details,
    startEdit, cancelEdit, setField, submit, logout,
  };
}

export type ProfileEditor = ReturnType<typeof useProfileEditor>;
