import type { Profile } from "./api";

export interface ProfileForm {
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  dob: string;
  pobCity: string;
}

type AuthUser = { email?: string | null; user_metadata?: Record<string, any> } | null | undefined;

/** The edit form, filled from the saved profile (falling back to the login details). */
export function profileToForm(p: Profile | null | undefined, user: AuthUser): ProfileForm {
  return {
    fullName: (p?.full_name as string) || (p?.fullName as string) || user?.user_metadata?.full_name || "",
    email: (p?.email as string) || user?.email || "",
    phone: (p?.phone as string) || user?.user_metadata?.phone || "",
    gender: (p?.gender as string) || "",
    dob: p?.dob ? new Date(p.dob).toISOString().split("T")[0] : "",
    pobCity: (p?.pob_city as string) || (p?.pobCity as string) || "",
  };
}

/**
 * Field errors for the edit form (empty when valid).
 * Phone is optional (email is the account identifier); only what was entered is checked.
 */
export function validateProfileForm(form: ProfileForm, today = new Date()): Record<string, string> {
  const errs: Record<string, string> = {};
  const digits = form.phone.replace(/\D/g, "");
  if (digits.length > 0 && digits.length !== 10) errs.phone = "Enter a 10-digit mobile number, or leave this blank.";
  if (form.dob && new Date(form.dob) > today) errs.dob = "Date of birth can't be in the future.";
  return errs;
}
