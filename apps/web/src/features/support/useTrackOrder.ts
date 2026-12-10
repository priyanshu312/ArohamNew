import { useState } from "react";
import { trackErrorMessage, trackOrder, type TrackingResult } from "./api";

export function useTrackOrder() {
  const [orderId, setOrderId] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);

  const track = async () => {
    if (!orderId.trim() || !contact.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await trackOrder(orderId, contact));
    } catch (e) {
      setError(trackErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return { orderId, setOrderId, contact, setContact, loading, error, result, track, reset: () => setResult(null) };
}
