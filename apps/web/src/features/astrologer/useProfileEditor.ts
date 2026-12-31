// The astrologer dashboard's profile editor. Loads the live profile (what
// customers see) and the changes waiting for review, and saves edits:
// photo, name, bio, title, experience, methods, topics and languages go to an
// admin for review; the slot fee changes straight away.
import { useCallback, useEffect, useState } from "react";
import { api } from "@ishavya/shared-api";
import { compressPhoto } from "@/lib/compressPhoto";
import { changedFields, profileFormError } from "./profileRules";
import { useSetListing } from "./useListing";

export type ReviewField =
  | "avatar_url" | "full_name" | "bio" | "title" | "experience_years"
  | "specialties" | "topics" | "languages";

export interface ProfileChange {
  id: string;
  field: ReviewField;
  new_value: unknown;
  status: "PENDING" | "REJECTED";
  reason?: string | null;
  created_at: string;
}

export interface ProfileForm {
  avatar_url: string;
  full_name: string;
  bio: string;
  title: string;
  experience_years: string;
  specialties: string[];
  topics: string[];
  languages: string[];
  consultation_fee: string;
}

const EMPTY: ProfileForm = {
  avatar_url: "", full_name: "", bio: "", title: "", experience_years: "",
  specialties: [], topics: [], languages: [], consultation_fee: "",
};

const asList = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

function toForm(a: any): ProfileForm {
  if (!a) return EMPTY;
  return {
    avatar_url: a.avatar_url || "",
    full_name: a.full_name || "",
    bio: a.bio && a.bio !== "PENDING_WIZARD_COMPLETION" ? a.bio : "",
    title: a.title || "",
    experience_years: a.experience_years != null ? String(a.experience_years) : "",
    specialties: asList(a.specialties),
    topics: asList(a.topics),
    languages: asList(a.languages),
    consultation_fee: a.consultation_fee != null ? String(a.consultation_fee) : "",
  };
}

// Shows the astrologer what they submitted: fields with a change waiting for
// review display the new value, not the live one.
export function withPending(f: ProfileForm, changes: ProfileChange[]): ProfileForm {
  const out = { ...f };
  for (const c of changes) {
    if (c.status !== "PENDING") continue;
    if (c.field === "specialties" || c.field === "topics" || c.field === "languages") out[c.field] = asList(c.new_value);
    else if (c.field === "experience_years") out.experience_years = String(c.new_value ?? "");
    else out[c.field] = String(c.new_value ?? "");
  }
  return out;
}

export function useProfileEditor(enabled = true) {
  const [live, setLive] = useState<ProfileForm>(EMPTY);
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  // What the form showed when loaded or last saved. Only fields that differ
  // from it are checked and sent, so an old gap (say, an empty title) doesn't
  // stop the astrologer saving a new fee.
  const [base, setBase] = useState<ProfileForm>(EMPTY);
  const [changes, setChanges] = useState<ProfileChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const setListing = useSetListing();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await api("/admin/onboarding/profile");
      const f = toForm(res?.astrologer);
      const list: ProfileChange[] = Array.isArray(res?.changes) ? res.changes : [];
      setLive(f);
      setForm(withPending(f, list));
      setBase(withPending(f, list));
      setChanges(list);
      setListing(res?.listing);
    } catch (e: any) {
      setError(e?.message || "Couldn't load your profile.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  const update = (fields: Partial<ProfileForm>) => {
    setNotice("");
    setForm((f) => ({ ...f, ...fields }));
  };

  const toggle = (key: "specialties" | "topics" | "languages", value: string) => {
    setNotice("");
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value],
    }));
  };

  const choosePhoto = async (file: File | null) => {
    if (!file) return;
    try {
      update({ avatar_url: await compressPhoto(file) });
    } catch (e: any) {
      setError(e?.message || "Couldn't use that photo.");
    }
  };

  const dirty = changedFields(form, base);

  const save = async () => {
    setError("");
    setNotice("");
    if (dirty.length === 0) return setNotice("Nothing to save: you haven't changed anything.");
    const problem = profileFormError(form, dirty);
    if (problem) return setError(problem);

    const body: Record<string, unknown> = {};
    for (const k of dirty) {
      if (k === "consultation_fee") body.consultation_fee = Number(form.consultation_fee.trim());
      else if (k === "experience_years") body.experience_years = form.experience_years.trim();
      else body[k] = typeof form[k] === "string" ? (form[k] as string).trim() : form[k];
    }

    setSaving(true);
    try {
      const res: any = await api("/admin/onboarding/profile", { method: "PUT", body: JSON.stringify(body) });
      const pending: ProfileChange[] = Array.isArray(res?.pending) ? res.pending : [];
      setChanges(pending);
      let savedLive = live;
      if (res?.astrologer) {
        savedLive = toForm(res.astrologer);
        setLive(savedLive);
      }
      // Keep what the astrologer typed on screen. The fee is live straight
      // away; take it from the answer only when the answer has it (it used to
      // blank the fee box when it didn't).
      const fee = res?.astrologer?.consultation_fee != null ? String(res.astrologer.consultation_fee) : form.consultation_fee;
      const next = { ...form, consultation_fee: fee };
      setForm(next);
      setBase(next);
      setListing(res?.listing);
      const waiting = pending.filter((c) => c.status === "PENDING").length;
      setNotice(waiting > 0
        ? `Saved. ${waiting} change${waiting === 1 ? " is" : "s are"} waiting for review. Customers see your current profile until then.`
        : "Saved.");
    } catch (e: any) {
      setError(e?.message || "Couldn't save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const pendingFor = (field: ReviewField) => changes.find((c) => c.field === field && c.status === "PENDING");
  const rejectedFor = (field: ReviewField) => (pendingFor(field) ? undefined : changes.find((c) => c.field === field && c.status === "REJECTED"));

  return { live, form, changes, loading, saving, error, notice, dirty: dirty.length > 0, update, toggle, choosePhoto, save, pendingFor, rejectedFor, reload: load };
}
