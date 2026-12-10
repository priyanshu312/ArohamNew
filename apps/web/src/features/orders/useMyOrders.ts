// The signed-in customer's orders, newest first, and cancelling one.
// The backend is the only source: an order that isn't in its response isn't an order.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { cancelMyOrder, listMyOrders, type Order } from "./api";

export const orderKeys = { mine: (userId: string) => ["orders", "mine", userId] as const };

export function useMyOrders({ enabled = true }: { enabled?: boolean } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: orderKeys.mine(userId ?? "anonymous"),
    queryFn: listMyOrders,
    enabled: Boolean(userId) && enabled,
    // Coming back to "My Orders" should show fresh statuses.
    refetchOnMount: "always",
  });

  const cancel = useMutation({
    mutationFn: (orderId: string) => cancelMyOrder(orderId),
    onSuccess: (_res, orderId) => {
      if (!userId) return;
      qc.setQueryData<Order[]>(orderKeys.mine(userId), (prev = []) =>
        prev.map((o) => (String(o.id) === String(orderId) ? { ...o, status: "CANCELLED" } : o)));
      qc.invalidateQueries({ queryKey: orderKeys.mine(userId) });
    },
  });

  return {
    orders: query.data ?? [],
    isLoading: Boolean(userId) && enabled && query.isPending,
    loadError: (query.error as Error | null) ?? null,
    /** Rejects with the server's error; see cancelErrorMessage. */
    cancelOrder: (orderId: string) => cancel.mutateAsync(orderId),
    isCancelling: cancel.isPending,
  };
}
