import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAddress, deleteAddress, listAddresses, updateAddress } from "./api";
import type { AddressInput, SavedAddress } from "./types";

export const addressKeys = {
  all: ["addresses"] as const,
  list: (userId: string) => [...addressKeys.all, userId] as const,
};

export function useAddressListQuery(userId: string | null | undefined) {
  return useQuery({
    queryKey: addressKeys.list(userId ?? "anonymous"),
    queryFn: listAddresses,
    enabled: Boolean(userId),
  });
}

export function useSaveAddressMutation(userId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string | null; input: AddressInput }) =>
      id ? updateAddress(id, input) : createAddress(input),
    onSuccess: (saved) => {
      if (!userId) return;
      // Show the saved address straight away, then refetch so the order and
      // default flags match the server.
      qc.setQueryData<SavedAddress[]>(addressKeys.list(userId), (prev = []) => {
        const rest = prev.filter((a) => a.id !== saved.id);
        const others = saved.isDefault ? rest.map((a) => ({ ...a, isDefault: false })) : rest;
        return [saved, ...others];
      });
      qc.invalidateQueries({ queryKey: addressKeys.list(userId) });
    },
  });
}

export function useDeleteAddressMutation(userId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAddress(id),
    onSuccess: (_void, id) => {
      if (!userId) return;
      qc.setQueryData<SavedAddress[]>(addressKeys.list(userId), (prev = []) => prev.filter((a) => a.id !== id));
      qc.invalidateQueries({ queryKey: addressKeys.list(userId) });
    },
  });
}
