// Saved delivery addresses for the signed-in customer.
// Used by checkout and the account page; the views only get data and actions.
import { useAuth } from "@ishavya/shared-auth";
import { useAddressListQuery, useDeleteAddressMutation, useSaveAddressMutation } from "./queries";
import type { AddressInput, SavedAddress } from "./types";

export interface UseAddresses {
  addresses: SavedAddress[];
  /** First load in progress (no data yet). */
  isLoading: boolean;
  /** Loading the list failed; `addresses` is empty. */
  loadError: Error | null;
  reload: () => void;
  /** Creates (no id) or updates (id) an address. Rejects with the server's message. */
  save: (input: AddressInput, id?: string | null) => Promise<SavedAddress>;
  isSaving: boolean;
  remove: (id: string) => Promise<void>;
  isRemoving: boolean;
}

export function useAddresses(): UseAddresses {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const list = useAddressListQuery(userId);
  const saveM = useSaveAddressMutation(userId);
  const removeM = useDeleteAddressMutation(userId);

  return {
    addresses: list.data ?? [],
    isLoading: Boolean(userId) && list.isPending,
    loadError: (list.error as Error | null) ?? null,
    reload: () => void list.refetch(),
    save: (input, id) => saveM.mutateAsync({ input, id }),
    isSaving: saveM.isPending,
    remove: (id) => removeM.mutateAsync(id),
    isRemoving: removeM.isPending,
  };
}
