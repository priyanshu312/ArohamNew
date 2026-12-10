import { useState } from "react";
import { checkDelivery, type DeliveryCheck } from "./delivery";

export function useDeliveryCheck() {
  const [pin, setPin] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<DeliveryCheck | null>(null);

  const check = async () => {
    setChecking(true);
    setResult(null);
    try {
      setResult(await checkDelivery(pin));
    } finally {
      setChecking(false);
    }
  };

  return { pin, setPin, checking, result, check };
}
