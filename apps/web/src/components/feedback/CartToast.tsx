// "<product> added to cart", shown briefly after any add. The cart decides
// when (useCart().toast holds the product name for ~2s); this decides the look.
import { Check } from "lucide-react";
import { useCart } from "@ishavya/shared-state";

export function CartToast() {
  const { toast } = useCart();
  return (
    <div
      style={{
        position: "fixed",
        top: 24,
        left: "50%",
        transform: `translateX(-50%) translateY(${toast ? "0" : "-120%"})`,
        opacity: toast ? 1 : 0,
        transition: "all 0.35s cubic-bezier(0.4,0,0.2,1)",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 20px",
          borderRadius: 16,
          background: "rgba(91,31,36,0.95)",
          backdropFilter: "blur(12px)",
          boxShadow: "0 8px 32px rgba(91,31,36,0.3), 0 2px 8px rgba(0,0,0,0.1)",
          color: "#FAF7F2",
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 13,
          fontWeight: 600,
          whiteSpace: "nowrap",
          maxWidth: "90vw",
        }}
      >
        <Check size={16} strokeWidth={2.5} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
          {toast} added to cart
        </span>
      </div>
    </div>
  );
}
