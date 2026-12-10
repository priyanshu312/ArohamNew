// The "write a review" form on a product page: open/close (asking a signed-out
// shopper to sign in first), the draft, posting, and removing your own review.
import { useState, type FormEvent } from "react";
import { useAuth } from "@ishavya/shared-auth";
import type { useReviews } from "@ishavya/shared-hooks/useReviews";

export type ReviewState = ReturnType<typeof useReviews>;
export const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function useReviewForm(state: ReviewState, autoOpen = false) {
  const { isLoggedIn, openAuth } = useAuth();
  const { myReview, submit, remove } = state;

  // "Open once signed in": set by "Write a review" while signed out, and by
  // arriving from My Orders (?review=1). The form shows as soon as both hold.
  const [wantOpen, setWantOpen] = useState(autoOpen);
  const open = wantOpen && isLoggedIn;
  // The shopper's edits; until they type, the form shows their existing review.
  const [draft, setDraft] = useState<{ rating?: number; title?: string; body?: string; name?: string }>({});
  const rating = draft.rating ?? myReview?.rating ?? 0;
  const title = draft.title ?? myReview?.title ?? "";
  const body = draft.body ?? myReview?.body ?? "";
  const name = draft.name ?? myReview?.name ?? "";
  const [error, setError] = useState<string | null>(null);
  const [thanks, setThanks] = useState(false);

  const start = () => {
    setThanks(false);
    setError(null);
    setWantOpen(true);
    if (!isLoggedIn) openAuth();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("Please choose a star rating.");
    const res = await submit({ rating, title, body, name });
    if (res.ok) {
      setWantOpen(false);
      setDraft({});
      setThanks(true);
      setError(null);
    } else {
      setError(res.error || "Could not post your review.");
    }
  };

  const onDelete = async () => {
    const res = await remove();
    if (res.ok) {
      setWantOpen(false);
      setThanks(false);
      setDraft({});
    } else {
      setError(res.error || "Could not remove your review.");
    }
  };

  return {
    open, rating, title, body, name, error, thanks, editing: !!myReview,
    setRating: (v: number) => setDraft(d => ({ ...d, rating: v })),
    setTitle: (v: string) => setDraft(d => ({ ...d, title: v })),
    setBody: (v: string) => setDraft(d => ({ ...d, body: v })),
    setName: (v: string) => setDraft(d => ({ ...d, name: v })),
    start, cancel: () => setWantOpen(false), onSubmit, onDelete,
  };
}

export type ReviewForm = ReturnType<typeof useReviewForm>;
