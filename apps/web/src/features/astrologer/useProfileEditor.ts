// The astrologer dashboard's profile editor. Loads the live profile (what
// customers see) and the changes waiting for review, and saves edits:
// photo, name, bio, title, experience, methods, topics and languages go to an
// admin for review; the slot fee changes straight away.
import { useCallback, useEffect, useState } from "react";
import { api } from "@ishavya/shared-api";
import { compressPhoto } from "@/lib/compressPhoto";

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
  const [changes, setChanges] = useState<ProfileChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res: any = await api("/admin/onboarding/profile");
      const f = toForm(res?.astrologer);
      const list: ProfileChange[] = Array.isArray(res?.changes) ? res.changes : [];
      setLive(f);
      setForm(withPending(f, list));
      setChanges(list);
    } catch (e: any) {
      setError(e?.message || "Couldn't load your profile.");
    } finally {
      setLoading(false);
    }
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

  const save = async () => {
    setError("");
    setNotice("");
    if (!form.full_name.trim()) return setError("Please enter your display name.");
    if (form.specialties.length === 0) return setError("Please select at least one method.");
    if (form.topics.length === 0) return setError("Please select at least one topic.");
    if (form.languages.length === 0) return setError("Please select at least one language.");
    const fee = parseInt(form.consultation_fee, 10);
    if (form.consultation_fee && (!Number.isFinite(fee) || fee < 100 || fee > 100000)) {
      return setError("Your fee must be between ₹100 and ₹1,00,000 per 30-minute slot.");
    }

    const body: Record<string, unknown> = {
      full_name: form.full_name,
      bio: form.bio,
      title: form.title,
      experience_years: form.experience_years,
      specialties: form.specialties,
      topics: form.topics,
      languages: form.languages,
    };
    if (form.avatar_url !== live.avatar_url) body.avatar_url = form.avatar_url;
    if (form.consultation_fee && form.consultation_fee !== live.consultation_fee) body.consultation_fee = fee;

    setSaving(true);
    try {
      const res: any = await api("/admin/onboarding/profile", { method: "PUT", body: JSON.stringify(body) });
      const pending: ProfileChange[] = Array.isArray(res?.pending) ? res.pending : [];
      setChanges(pending);
      if (res?.astrologer) {
        const f = toForm(res.astrologer);
        setLive(f);
        // Keep what the astrologer typed on screen; only the fee is live already.
        setForm((cur) => ({ ...cur, consultation_fee: f.consultation_fee }));
      }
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

  return { live, form, changes, loading, saving, error, notice, update, toggle, choosePhoto, save, pendingFor, rejectedFor, reload: load };
}
