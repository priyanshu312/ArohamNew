// The footer newsletter form: one email field, saved through the backend.
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { subscribeToNewsletter } from "./api";
import { isValidEmail } from "./useContactForm";

export function useNewsletter() {
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const save = useMutation({ mutationFn: subscribeToNewsletter, onSuccess: () => setEmail("") });

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!isValidEmail(email)) { setInvalid(true); return; }
    setInvalid(false);
    save.mutate(email);
  };

  return {
    email,
    setEmail: (v: string) => { setEmail(v); setInvalid(false); if (save.isSuccess || save.isError) save.reset(); },
    submit,
    sending: save.isPending,
    done: save.isSuccess,
    error: invalid ? "Please enter a valid email address." : save.isError ? "We couldn't save your email. Please try again." : null,
  };
}

export type NewsletterModel = ReturnType<typeof useNewsletter>;
