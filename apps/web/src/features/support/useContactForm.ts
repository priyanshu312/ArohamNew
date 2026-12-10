import { useState } from "react";
import { sendContactMessage, type ContactMessage } from "./api";

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export type ContactOutcome = { ok: true } | { ok: false; message: string } | { ok: false; incomplete: true };

export function useContactForm() {
  const [form, setForm] = useState<ContactMessage>({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (): Promise<ContactOutcome> => {
    if (!form.name || !form.email || !form.message) return { ok: false, incomplete: true };
    if (!isValidEmail(form.email)) return { ok: false, message: "Please enter a valid email address." };
    setLoading(true);
    try {
      await sendContactMessage({ name: form.name, email: form.email, message: form.message });
      setSubmitted(true);
      return { ok: true };
    } catch (e: any) {
      console.error("Error sending message:", e);
      return { ok: false, message: `Failed to send message: ${e?.message || JSON.stringify(e)}` };
    } finally {
      setLoading(false);
    }
  };

  return { form, setForm, submitted, setSubmitted, loading, submit };
}
