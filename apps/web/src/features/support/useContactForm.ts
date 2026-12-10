// The contact form. Topic and order ID are folded into the saved message, so
// the existing contact_messages table (name, email, message) is unchanged.
import { useState } from "react";
import { sendContactMessage } from "./api";

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export const CONTACT_TOPICS = ["A consultation", "An order", "My account", "Something else"] as const;

export interface ContactForm { name: string; email: string; topic: string; orderId: string; message: string }
const EMPTY: ContactForm = { name: "", email: "", topic: CONTACT_TOPICS[0], orderId: "", message: "" };

export function composeMessage(f: ContactForm) {
  const head = [`Topic: ${f.topic}`, f.orderId.trim() ? `Order/booking ID: ${f.orderId.trim()}` : ""].filter(Boolean).join(" · ");
  return `${head}\n\n${f.message.trim()}`;
}

export function useContactForm() {
  const [form, setForm] = useState<ContactForm>(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const setField = <K extends keyof ContactForm>(k: K, v: ContactForm[K]) => { setForm(f => ({ ...f, [k]: v })); setError(""); };

  const submit = async () => {
    if (loading) return false;
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) { setError("Please fill in your name, email and message."); return false; }
    if (!isValidEmail(form.email)) { setError("Please enter a valid email address."); return false; }
    setLoading(true);
    setError("");
    try {
      await sendContactMessage({ name: form.name.trim(), email: form.email.trim(), message: composeMessage(form) });
      setSubmitted(true);
      return true;
    } catch {
      setError("We couldn't send your message. Please try again, or write to us on WhatsApp.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setForm(EMPTY); setSubmitted(false); setError(""); };

  return { form, setField, submitted, loading, error, submit, reset };
}

export type ContactFormModel = ReturnType<typeof useContactForm>;
