// The note an astrologer login sees when it tries to buy, save or book.
import { useEffect, useRef, useState } from "react";
import { CUSTOMER_ONLY_EVENT, CUSTOMER_ONLY_MESSAGE } from "@/features/auth";
import { IshPortal } from "./IshPortal";

export function CustomerOnlyToast() {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const show = () => {
      setShown(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShown(false), 3500);
    };
    window.addEventListener(CUSTOMER_ONLY_EVENT, show);
    return () => {
      window.removeEventListener(CUSTOMER_ONLY_EVENT, show);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  return (
    <IshPortal>
      <div className={shown ? "toast show" : "toast"} role="status">{shown && CUSTOMER_ONLY_MESSAGE}</div>
    </IshPortal>
  );
}
