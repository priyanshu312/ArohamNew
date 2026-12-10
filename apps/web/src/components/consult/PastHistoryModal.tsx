// Past consultations: the list of earlier chats and the selected transcript,
// in the agency chat-room style.
import { createPortal } from "react-dom";
import { inr } from "@/components/site/format";
import "@/styles/agency/pages/chat.css";

interface PastHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  userHistorySessions: any[];
  selectedHistorySession: any;
  historySessionMessages: any[];
  onSelectSession: (sess: any) => void;
  onAddToCart: (p: any) => void;
  astrologers: any[];
}

const when = (iso: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

export function PastHistoryModal({
  isOpen, onClose, userHistorySessions: list, selectedHistorySession: sel, historySessionMessages: msgs,
  onSelectSession, onAddToCart, astrologers,
}: PastHistoryModalProps) {
  if (!isOpen) return null;
  const nameOf = (id: string) => astrologers.find(a => a.id === id)?.name || "Your astrologer";

  return createPortal(
    <div className="ish pg-chat">
      <div className="modal open" onClick={onClose} style={{ padding: 0 }}>
        <div className="room on over" role="dialog" aria-modal="true" aria-label="Past consultations" onClick={e => e.stopPropagation()}
          style={{ width: "min(1000px,100%)", height: "min(860px,100dvh)", borderRadius: "clamp(0px, 3vw, 28px)" }}>
          <div className="r-head">
            <div style={{ minWidth: 0 }}><b>Past consultations</b><small>{list.length} {list.length === 1 ? "chat" : "chats"}</small></div>
            <button type="button" className="r-end" style={{ background: "rgba(255,255,255,.14)", marginLeft: "auto" }} onClick={onClose}>Close</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,300px) minmax(0,1fr)", flex: 1, minHeight: 0 }} className="hist-grid">
            <div style={{ overflowY: "auto", borderRight: "1px solid var(--line)", padding: 12, background: "#fff" }} role="list">
              {!list.length && <p className="muted" style={{ padding: 20, textAlign: "center" }}>No past consultations yet.</p>}
              {list.map(s => {
                const on = sel?.id === s.id;
                return (
                  <button key={s.id} type="button" role="listitem" aria-pressed={on} onClick={() => onSelectSession(s)}
                    style={{ display: "block", width: "100%", textAlign: "left", padding: "12px 14px", borderRadius: 14, marginBottom: 6,
                      background: on ? "var(--maroon)" : "var(--cream)", color: on ? "#fff" : "var(--ink)" }}>
                    <b style={{ display: "block", fontSize: 15 }}>{nameOf(s.astrologer_id)}</b>
                    <small style={{ opacity: .75 }}>{when(s.created_at)}</small>
                  </button>
                );
              })}
            </div>
            <div className="msgs">
              {!sel ? (
                <div className="m sys" style={{ margin: "auto" }}>Choose a chat to read it again.</div>
              ) : msgs.map(m => {
                if ((m.text || "").startsWith("Consultation ended")) return <div key={m.id} className="m sys">{m.text}</div>;
                return (
                  <div key={m.id} className={m.sender === "user" ? "m me" : "m them"} style={{ whiteSpace: "pre-line" }}>
                    {m.text}
                    {m.recommendedProduct && (
                      <span className="mini-line" style={{ marginTop: 8, background: "var(--cream)", borderRadius: 12, padding: 8, color: "var(--ink)" }}>
                        {m.recommendedProduct.img ? <img src={m.recommendedProduct.img} alt="" /> : <span />}
                        <span><b>{m.recommendedProduct.name}</b><small>{inr(m.recommendedProduct.price)}</small></span>
                        <button type="button" className="btn btn-dark btn-sm" onClick={() => onAddToCart(m.recommendedProduct)}>Add to cart</button>
                      </span>
                    )}
                    {m.timestamp && <small>{m.timestamp}</small>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
