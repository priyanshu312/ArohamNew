// An in-page "are you sure?" in the agency modal style. Escape and the
// backdrop close it, except while the action is running: closing mid-request
// would leave the customer unsure whether it went through.
import { useEffect, type ReactNode } from "react";

export function ConfirmModal({ open, title, children, confirmLabel, busyLabel, busy, error, onConfirm, onClose, cancelLabel = "Keep it" }: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
  cancelLabel?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, busy, onClose]);

  if (!open) return null;
  return (
    <div className="modal open" onClick={() => { if (!busy) onClose(); }}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="confirm-title"
        style={{ width: "min(460px,100%)" }} onClick={e => e.stopPropagation()}>
        <button type="button" className="x" aria-label="Close" onClick={onClose} disabled={busy}>✕</button>
        <h3 id="confirm-title">{title}</h3>
        {children && <div style={{ marginTop: 14 }}>{children}</div>}
        {error && <p className="form-err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={busy}>{cancelLabel}</button>
          <button type="button" className="btn btn-dark" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : error ? "Try again" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
