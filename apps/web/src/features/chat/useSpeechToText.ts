// Voice typing for the consultation chats, using the browser's built-in
// speech recognition (Web Speech API): free, no key. Chrome, Edge and Safari
// support it; elsewhere `supported` is false and the mic button is hidden.
// Plan: docs/chat/voice-to-text-plan.md.
//
// Spoken words are added after whatever is already typed, shown live while
// speaking, and never sent automatically.
import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceLang = "en-IN" | "hi-IN";
export const VOICE_LANGS: { id: VoiceLang; label: string; name: string }[] = [
  { id: "en-IN", label: "EN", name: "English" },
  { id: "hi-IN", label: "हिं", name: "Hindi" },
];
const LANG_KEY = "ishavya_voice_lang";

export type VoiceError = "permission" | "failed" | null;

/* Minimal typing for the parts of SpeechRecognition we use. */
interface RecognitionResult { 0: { transcript: string }; isFinal: boolean }
interface RecognitionEvent { results: ArrayLike<RecognitionResult> }
export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function savedLang(): VoiceLang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === "hi-IN" ? "hi-IN" : "en-IN";
  } catch {
    return "en-IN";
  }
}

/** Joins typed text and spoken text with one space. */
export function appendSpoken(base: string, spoken: string): string {
  const s = spoken.trim();
  if (!s) return base;
  const b = base.replace(/\s+$/, "");
  return b ? `${b} ${s}` : s;
}

export function useSpeechToText(value: string, onChange: (text: string) => void) {
  const Ctor = getRecognitionCtor();
  const [listening, setListening] = useState(false);
  const [lang, setLangState] = useState<VoiceLang>(savedLang);
  const [error, setError] = useState<VoiceError>(null);
  const rec = useRef<Recognition | null>(null);
  const valueRef = useRef(value);
  const changeRef = useRef(onChange);
  valueRef.current = value;
  changeRef.current = onChange;

  const stop = useCallback(() => {
    rec.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (!Ctor || rec.current) return;
    const base = valueRef.current;
    const r = new Ctor();
    r.lang = lang;
    // One phrase per tap: stops by itself after a pause. (Continuous mode
    // repeats words on Android Chrome.)
    r.continuous = false;
    r.interimResults = true;
    r.onresult = (e) => {
      const spoken = Array.from(e.results).map((res) => res[0]?.transcript || "").join("");
      changeRef.current(appendSpoken(base, spoken));
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setError("permission");
      else if (e.error !== "no-speech" && e.error !== "aborted") setError("failed");
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    setError(null);
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setError("failed");
    }
  }, [Ctor, lang]);

  const toggle = useCallback(() => (rec.current ? stop() : start()), [start, stop]);

  const setLang = useCallback((next: VoiceLang) => {
    setLangState(next);
    try { localStorage.setItem(LANG_KEY, next); } catch { /* private mode */ }
  }, []);

  // Stop listening if the chat closes.
  useEffect(() => () => rec.current?.abort(), []);

  return { supported: Boolean(Ctor), listening, lang, setLang, error, start, stop, toggle };
}
