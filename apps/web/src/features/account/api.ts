// The only module that talks to the backend about the customer's profile.
import { api } from "@ishavya/shared-api";

export interface Profile {
  id?: string;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  dob?: string | null;
  pob_city?: string | null;
  created_at?: string | null;
  [key: string]: any;
}

/** Only the fields sent are changed. */
export type ProfilePatch = Partial<{
  fullName: string;
  phone: string;
  gender: string;
  dob: string;
  pobCity: string;
}>;

export async function getProfile(): Promise<Profile | null> {
  const res = await api("/auth/profile");
  return res && res.id ? (res as Profile) : null;
}

/** Blank fields are stored as NULL by the backend; omitted fields are left as they are. */
export function updateProfile(patch: ProfilePatch) {
  return api("/auth/profile", { method: "POST", body: JSON.stringify(patch) });
}
