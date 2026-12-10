// Booking paid consultation slots with one astrologer: pick a day and times,
// review, pay with Razorpay, then the server confirms. Held slots are freed
// as soon as the customer backs out of paying.
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import { MAROON } from "@ishavya/shared-config/theme";
import { loadRazorpay, openRazorpayCheckout } from "@/lib/razorpay";
import { createSlotBooking, listSlots, releaseSlotBooking, verifySlotBooking } from "./api";
import { formatSlotRange, istDayKey } from "./slotTime";
import type { Astrologer, Slot } from "./types";

/** Used when the server doesn't say. */
export const DEFAULT_SLOT_FEE = 500;

// The server holds slots for 15 minutes; the checkout closes well before.
const CHECKOUT_TIMEOUT_SECONDS = 600;

/** Slots grouped by IST day, in the server's order. */
export function groupSlotsByDay(slots: Slot[]): [string, Slot[]][] {
  const map = new Map<string, Slot[]>();
  for (const s of slots) {
    const k = istDayKey(s.start);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(s);
  }
  return Array.from(map.entries());
}

export function paymentProblemMessage(problem: string | undefined, paymentId: string | undefined) {
  return (
    `${problem || "We could not confirm your booking."} ` +
    `Payment ref: ${paymentId || "unknown"}. ` +
    `Please send it to us on WhatsApp (8306160032) and we will sort it out. Do not pay again.`
  );
}

export function useSlotBooking(astrologer: Astrologer | null, onBooked: () => void) {
  const { user } = useAuth();
  const astroId = astrologer?.id;

  const slotsQuery = useQuery({
    queryKey: ["consult-slots", astroId],
    queryFn: () => listSlots(astroId!),
    enabled: !!astroId,
    gcTime: 0, // always show fresh availability when the picker opens
  });
  const data = slotsQuery.data;
  const fee = slotsQuery.data?.fee ?? null;

  const [day, setDay] = useState<string | null>(null);
  const [pickedSlots, setPickedSlots] = useState<Slot[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmedSlots, setConfirmedSlots] = useState<Slot[] | null>(null);
  const [actionError, setActionError] = useState("");

  // A different astrologer (or the picker reopening) starts over.
  useEffect(() => {
    setDay(null); setPickedSlots([]); setReviewing(false); setConfirmedSlots(null); setActionError(""); setPaying(false);
  }, [astroId]);

  const days = useMemo(() => groupSlotsByDay(data?.slots ?? []), [data]);
  useEffect(() => {
    if (days.length && (!day || !days.some(([k]) => k === day))) setDay(days[0][0]);
  }, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSlot = (s: Slot) => {
    setPickedSlots(prev =>
      prev.some(x => x.start === s.start)
        ? prev.filter(x => x.start !== s.start)
        : [...prev, s].sort((a, b) => a.start.localeCompare(b.start))
    );
  };

  const pay = async () => {
    if (!astrologer || !pickedSlots.length) return;
    setPaying(true);
    setActionError("");
    if (!(await loadRazorpay())) {
      setPaying(false);
      setActionError("Could not load the payment gateway. Please check your connection and try again.");
      return;
    }

    let booking;
    try {
      booking = await createSlotBooking(astrologer.id, pickedSlots.map(s => s.start));
    } catch (e: any) {
      // Usually someone else took a slot first: show the fresh list.
      setPaying(false);
      setReviewing(false);
      setPickedSlots([]);
      setActionError(e?.message || "Could not book selected slots.");
      void slotsQuery.refetch();
      return;
    }

    const phone = String(user?.user_metadata?.phone || "").replace(/\D/g, "").slice(-10);
    const many = Array.isArray(booking.slots) && booking.slots.length > 1;
    const outcome = await openRazorpayCheckout({
      key: booking.keyId,
      orderId: booking.razorpayOrderId,
      amountPaise: booking.amount,
      name: "Ishavya",
      description: many
        ? `Consultation · ${booking.slots!.length} slots`
        : `Consultation · ${formatSlotRange(booking.slotStart, booking.slotEnd)}`,
      image: `${window.location.origin}/icon-192.png`,
      timeoutSeconds: CHECKOUT_TIMEOUT_SECONDS,
      prefill: {
        name: user?.user_metadata?.full_name || "",
        email: user?.email || "",
        contact: phone.length === 10 ? `+91${phone}` : "",
      },
      themeColor: MAROON,
    });

    if (outcome.status !== "paid") {
      setPaying(false);
      releaseSlotBooking(booking.bookingId).catch(() => {});
      return;
    }

    const { response } = outcome;
    try {
      await verifySlotBooking(booking.bookingId, {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      setConfirmedSlots(booking.slots?.length ? booking.slots : [{ start: booking.slotStart, end: booking.slotEnd }]);
      onBooked();
    } catch (e: any) {
      setActionError(paymentProblemMessage(e?.message, response.razorpay_payment_id));
    } finally {
      setPaying(false);
    }
  };

  const loadError = slotsQuery.isError && !slotsQuery.data
    ? (slotsQuery.error as Error)?.message || "Could not load slots."
    : "";

  return {
    fee,
    pricePerSlot: fee || DEFAULT_SLOT_FEE,
    isLoading: !!astroId && slotsQuery.isPending,
    error: actionError || loadError,
    days,
    day,
    setDay,
    daySlots: days.find(([k]) => k === day)?.[1] || [],
    pickedSlots,
    toggleSlot,
    reviewing,
    startReview: () => { setActionError(""); setReviewing(true); },
    backToSlots: () => { setActionError(""); setReviewing(false); },
    paying,
    pay,
    confirmedSlots,
  };
}

export type SlotBookingModel = ReturnType<typeof useSlotBooking>;
