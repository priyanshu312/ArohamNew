// Mic button with an English/Hindi switch, for both consultation chats.
// Renders nothing where the browser has no speech recognition (Firefox) or
// when FEATURE_VOICE_TYPING is off.
import { FEATURE_VOICE_TYPING } from "@/config/features";
import { useSpeechToText, VOICE_LANGS } from "@/features/chat/useSpeechToText";

interface MicButtonProps {
  value: string;
  onChange: (text: string) => void;
  /** "customer" uses the agency chat style, "astrologer" the dashboard style. */
  variant: "customer" | "astrologer";
  disabled?: boolean;
}

const ERRORS = {
  permission: "Allow microphone access in your browser settings to use voice typing.",
  failed: "Voice typing didn't work. Please try again or type your message.",
} as const;

export function MicButton({ value, onChange, variant, disabled }: MicButtonProps) {
  const v = useSpeechToText(value, onChange);
  if (!FEATURE_VOICE_TYPING || !v.supported) return null;

  const customer = variant === "customer";
  const langBtn = customer
    ? "px-2 h-[46px] rounded-full border text-sm font-semibold"
    : "px-2 h-12 rounded-xl border text-xs font-bold";
  const micBtn = customer
    ? "w-[46px] h-[46px] rounded-full grid place-items-center flex-none border"
    : "w-12 h-12 rounded-xl grid place-items-center flex-none border";
  const current = VOICE_LANGS.find((l) => l.id === v.lang) || VOICE_LANGS[0];
  const next = VOICE_LANGS.find((l) => l.id !== v.lang) || VOICE_LANGS[0];

  return (
    <div className="relative flex items-end gap-1.5 flex-none">
      <button
        type="button"
        className={langBtn}
        style={{ borderColor: "rgba(91,31,36,.2)", color: "#5B1F24", background: "#fff" }}
        onClick={() => v.setLang(next.id)}
        disabled={v.listening}
        aria-label={`Voice typing language: ${current.name}. Switch to ${next.name}.`}
        title={`Speaking ${current.name}. Tap for ${next.name}.`}
      >
        {current.label}
      </button>
      <button
        type="button"
        className={v.listening ? `${micBtn} animate-pulse` : micBtn}
        style={v.listening
          ? { background: "#C0392B", borderColor: "#C0392B", color: "#fff" }
          : { background: "#fff", borderColor: "rgba(91,31,36,.2)", color: "#5B1F24" }}
        onClick={v.toggle}
        disabled={disabled}
        aria-pressed={v.listening}
        aria-label={v.listening ? "Stop voice typing" : `Speak your message in ${current.name}`}
        title={v.listening ? "Listening… tap to stop" : `Speak (${current.name})`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 17v5" />
        </svg>
      </button>
      {v.error && (
        <p role="alert" className="absolute bottom-full right-0 mb-2 w-64 p-2 rounded-lg text-xs font-semibold bg-red-50 border border-red-200 text-red-800">
          {ERRORS[v.error]}
        </p>
      )}
    </div>
  );
}
