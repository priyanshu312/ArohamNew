import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { appendSpoken, useSpeechToText, type Recognition } from "./useSpeechToText";
import { MicButton } from "@/components/chat/MicButton";

// A fake speech engine standing in for the browser's.
let last: FakeRecognition | null = null;
class FakeRecognition implements Recognition {
  lang = "";
  continuous = true;
  interimResults = false;
  onresult: Recognition["onresult"] = null;
  onerror: Recognition["onerror"] = null;
  onend: Recognition["onend"] = null;
  started = false;
  constructor() { last = this; }
  start() { this.started = true; }
  stop() { this.onend?.(); }
  abort() { this.onend?.(); }
  say(...parts: string[]) {
    this.onresult?.({ results: parts.map((t, i) => ({ 0: { transcript: t }, isFinal: i < parts.length - 1 })) });
  }
}

const win = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };

beforeEach(() => {
  win.webkitSpeechRecognition = FakeRecognition;
  localStorage.clear();
  last = null;
});
afterEach(() => {
  delete win.webkitSpeechRecognition;
  delete win.SpeechRecognition;
});

describe("appendSpoken", () => {
  it("adds spoken words after what's typed, with one space", () => {
    expect(appendSpoken("Namaste", " my question ")).toBe("Namaste my question");
    expect(appendSpoken("", "hello")).toBe("hello");
    expect(appendSpoken("typed ", "")).toBe("typed ");
  });
});

describe("useSpeechToText", () => {
  it("shows words live after the typed text, in English by default", () => {
    let text = "Hi";
    const { result } = renderHook(() => useSpeechToText(text, (t) => { text = t; }));
    act(() => result.current.start());
    expect(result.current.listening).toBe(true);
    expect(last!.lang).toBe("en-IN");
    expect(last!.continuous).toBe(false);
    expect(last!.interimResults).toBe(true);
    act(() => last!.say("my marriage", " is delayed"));
    expect(text).toBe("Hi my marriage is delayed");
    act(() => result.current.stop());
    expect(result.current.listening).toBe(false);
  });

  it("listens in Hindi once chosen, and remembers it", () => {
    const { result } = renderHook(() => useSpeechToText("", () => {}));
    act(() => result.current.setLang("hi-IN"));
    act(() => result.current.start());
    expect(last!.lang).toBe("hi-IN");
    expect(localStorage.getItem("ishavya_voice_lang")).toBe("hi-IN");
    const again = renderHook(() => useSpeechToText("", () => {}));
    expect(again.result.current.lang).toBe("hi-IN");
  });

  it("reports a refused microphone", () => {
    const { result } = renderHook(() => useSpeechToText("", () => {}));
    act(() => result.current.start());
    act(() => last!.onerror?.({ error: "not-allowed" }));
    expect(result.current.error).toBe("permission");
  });

  it("ignores silence", () => {
    const { result } = renderHook(() => useSpeechToText("", () => {}));
    act(() => result.current.start());
    act(() => last!.onerror?.({ error: "no-speech" }));
    expect(result.current.error).toBe(null);
  });
});

describe("MicButton", () => {
  it("is hidden where the browser can't do speech recognition", () => {
    delete win.webkitSpeechRecognition;
    const { container } = render(<MicButton value="" onChange={() => {}} variant="customer" />);
    expect(container.innerHTML).toBe("");
  });

  it("switches language and starts listening", () => {
    render(<MicButton value="" onChange={() => {}} variant="astrologer" />);
    fireEvent.click(screen.getByRole("button", { name: /Switch to Hindi/ }));
    fireEvent.click(screen.getByRole("button", { name: /Speak your message in Hindi/ }));
    expect(last!.started).toBe(true);
    expect(last!.lang).toBe("hi-IN");
    expect(screen.getByRole("button", { name: "Stop voice typing" })).toHaveAttribute("aria-pressed", "true");
  });
});
