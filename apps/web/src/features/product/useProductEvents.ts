// Shopping events for the recommendation engine. A no-op while
// FEATURE_RECOMMENDATIONS is off.
import { useAuth } from "@ishavya/shared-auth";
import { FEATURE_RECOMMENDATIONS } from "@/config/features";
import { localStore } from "@/lib/storage";
import { sendProductEvent, type ProductEvent } from "./api";

const GUEST_ID_KEY = "Ishavya_guest_user_id";

export function useProductEvents() {
  const { user } = useAuth();
  return (productId: number | string, eventType: ProductEvent) => {
    if (!FEATURE_RECOMMENDATIONS) return;
    const userId = user?.id || localStore.getString(GUEST_ID_KEY) || "anonymous_user";
    void sendProductEvent(String(userId), productId, eventType);
  };
}
