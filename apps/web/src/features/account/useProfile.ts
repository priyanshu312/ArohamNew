// The signed-in customer's profile: load it and save changes.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { getProfile, updateProfile, type Profile } from "./api";
import type { ProfileForm } from "./profileForm";

export const profileKeys = { detail: (userId: string) => ["profile", userId] as const };

export function useProfile() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: profileKeys.detail(userId ?? "anonymous"),
    queryFn: getProfile,
    enabled: Boolean(userId),
  });

  const mutation = useMutation({
    mutationFn: (form: ProfileForm) =>
      updateProfile({
        fullName: form.fullName,
        phone: form.phone.replace(/\D/g, ""),
        gender: form.gender || "",
        dob: form.dob || "",
        pobCity: form.pobCity || "",
      }),
    onSuccess: (_res, form) => {
      if (!userId) return;
      qc.setQueryData<Profile | null>(profileKeys.detail(userId), (prev) => ({
        ...(prev ?? {}),
        id: userId,
        full_name: form.fullName,
        phone: form.phone.replace(/\D/g, "") || null,
        gender: form.gender || null,
        dob: form.dob || null,
        pob_city: form.pobCity || null,
      }));
      qc.invalidateQueries({ queryKey: profileKeys.detail(userId) });
    },
  });

  return {
    profile: query.data ?? null,
    isLoading: Boolean(userId) && query.isPending,
    loadError: (query.error as Error | null) ?? null,
    /** Saves the form; rejects with the server's message. */
    save: (form: ProfileForm) => mutation.mutateAsync(form),
    isSaving: mutation.isPending,
  };
}
