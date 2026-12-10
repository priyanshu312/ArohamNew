// One box per digit, in the agency's .otp grid. Typing moves forward,
// Backspace on an empty box moves back, and pasting fills every box. The
// length comes from the caller, never assumed: a longer code used to be cut
// short on paste and then fail with no useful error.
import { useRef } from "react";

export function OtpFields({ value, onChange, onComplete, disabled }: {
  value: string[];
  onChange: (v: string[]) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
}) {
  const len = value.length;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (i: number) => refs.current[Math.max(0, Math.min(i, len - 1))]?.focus();

  const fill = (raw: string, from: number) => {
    const digits = raw.replace(/\D/g, "").slice(0, len - from);
    if (!digits) return;
    const next = [...value];
    digits.split("").forEach((d, k) => { next[from + k] = d; });
    onChange(next);
    focus(from + digits.length);
    if (next.every(Boolean)) onComplete?.(next.join(""));
  };

  return (
    <div className="otp" role="group" aria-label="Login code">
      {value.map((digit, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          className="input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={i === 0 ? len : 1}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          autoFocus={i === 0}
          disabled={disabled}
          value={digit}
          onChange={e => fill(e.target.value, i)}
          onKeyDown={e => {
            if (e.key !== "Backspace") return;
            if (!value[i] && i > 0) focus(i - 1);
            const next = [...value];
            next[i] = "";
            onChange(next);
          }}
          onPaste={e => { e.preventDefault(); fill(e.clipboardData.getData("text"), 0); }}
        />
      ))}
    </div>
  );
}
