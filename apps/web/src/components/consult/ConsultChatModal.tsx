// The consultation chat, in the agency's chat-room style, adapted for booked
// slots: the header counts down to the end of the slot (no per-minute meter
// or wallet), with a notice in the last five minutes.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { inr } from "@/components/site/format";
import "@/styles/agency/pages/chat.css";
import { CUSTOMER_CHAT_NOTICE } from "@/config/chatSafety";
import { MicButton } from "@/components/chat/MicButton";

interface ConsultChatModalProps {
  session: any;
  selectedAstrologer: any;
  messages: any[];
  inputMessage: string;
  isTyping: boolean;
  onInputChange: (val: string) => void;
  onSendMessage: (text?: string) => void;
  onEndSession: () => void;
  onClose: () => void;
  onAddToCart: (product: any) => void;
  localCartToast: string | null;
  /** When the booked slot ends (ISO). Without it, no countdown is shown. */
  slotEndsAt?: string | null;
}

const STARTERS = [
  "Which Rudraksha suits my rashi?",
  "Which gemstone should I wear for my career?",
  "How do I calm a difficult planetary period?",
  "Which Vastu remedy brings peace at home?",
];

function useSecondsLeft(endsAt?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  return Math.max(0, Math.floor((new Date(endsAt).getTime() - now) / 1000));
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function ConsultChatModal({
  session, selectedAstrologer: a, messages, inputMessage, isTyping,
  onInputChange, onSendMessage, onEndSession, onClose, onAddToCart, localCartToast, slotEndsAt,
}: ConsultChatModalProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const left = useSecondsLeft(slotEndsAt);
  const ended = session?.status === "completed" || session?.status === "ended";

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages, isTyping]);

  // After the chat ends, go back to the consult page.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!ended) return;
    const t = setTimeout(() => closeRef.current(), 3000);
    return () => clearTimeout(t);
  }, [ended]);

  if (!session || !a) return null;
  const pending = session.status === "pending";
  const over = ended || left === 0;

  return createPortal(
    <div className="ish pg-chat">
      <div className="modal open" style={{ padding: 0 }}>
        <div className={over ? "room on over" : "room on"} role="dialog" aria-modal="true" aria-label={`Chat with ${a.name}`}
          style={{ width: "min(960px,100%)", height: "min(860px,100dvh)", borderRadius: "clamp(0px, 3vw, 28px)" }}>
          <div className="r-head">
            <button type="button" onClick={onClose} aria-label="Back" style={{ color: "#fff", fontSize: 22, marginRight: 2 }}>←</button>
            <span className="av">{a.avatar && <img src={a.avatar} alt="" />}<i /></span>
            <div style={{ minWidth: 0 }}>
              <b>{a.name}</b>
              <small>{pending ? "Connecting…" : ended ? "Chat ended" : a.title || "Your astrologer"}</small>
            </div>
            {left !== null && !ended && (
              <span className="tm" aria-live="off">{mmss(left)}<small>left in your slot</small></span>
            )}
            {!ended && <button type="button" className="r-end" onClick={onEndSession}>End chat</button>}
          </div>

          {left !== null && left > 0 && left <= 300 && !ended && (
            <div className="low on" role="status" style={{ padding: "10px 20px", background: "var(--peach)", fontSize: 14, fontWeight: 600 }}>
              Your slot ends in {Math.ceil(left / 60)} min. Book another slot from Consult if you'd like more time.
            </div>
          )}

          {pending ? (
            <div className="msgs" style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
              {a.avatar && <img src={a.avatar} alt="" style={{ width: 84, height: 84, borderRadius: "50%", objectFit: "cover" }} />}
              <b style={{ fontFamily: "var(--serif)", fontSize: 24, fontWeight: 500 }}>Connecting to {a.name}…</b>
              <p className="muted" style={{ maxWidth: 420 }}>Your astrologer will join in a moment.</p>
            </div>
          ) : (
            <div className="msgs" ref={scroller}>
              <div className="m sys">Your chat with {a.name} has started. Ask anything; your birth details stay private.</div>
              <div className="m sys" role="note">{CUSTOMER_CHAT_NOTICE}</div>
              {messages.map(m => (
                <div key={m.id} className={m.sender === "user" ? "m me" : "m them"}>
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
              ))}
              <div className={isTyping ? "typing on" : "typing"} aria-label={`${a.name} is typing`}><i /><i /><i /></div>
              {ended && <div className="m sys">This chat has ended. Taking you back to Consult…</div>}
              {!ended && left === 0 && <div className="m sys">Your slot has ended.</div>}
            </div>
          )}

          {!pending && !over && messages.length < 3 && (
            <div className="quick">
              {STARTERS.map(q => <button key={q} type="button" onClick={() => onSendMessage(q)}>{q}</button>)}
            </div>
          )}

          {!pending && !over && (
            <form className="composer" onSubmit={e => { e.preventDefault(); onSendMessage(); }}>
              <textarea rows={1} aria-label="Message" placeholder="Type your message…" value={inputMessage}
                onChange={e => onInputChange(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSendMessage(); } }} />
              <MicButton value={inputMessage} onChange={onInputChange} variant="customer" />
              <button className="send" aria-label="Send" disabled={!inputMessage.trim()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4z" /></svg>
              </button>
            </form>
          )}
        </div>
      </div>
      {localCartToast && <div className="toast show" role="status" style={{ zIndex: 200 }}>{localCartToast} added to cart</div>}
    </div>,
    document.body
  );
}
