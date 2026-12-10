// Loads Razorpay's checkout script once, with a few retries. Shared by product
// checkout and consultation booking (each used to have its own copy).
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let loading: Promise<boolean> | null = null;

export function loadRazorpay(retries = 3, retryDelayMs = 1000): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);
  if (loading) return loading;

  loading = new Promise<boolean>((resolve) => {
    let attempt = 0;
    const tryLoad = () => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        script.remove();
        attempt += 1;
        if (attempt < retries) setTimeout(tryLoad, retryDelayMs);
        else resolve(false);
      };
      document.body.appendChild(script);
    };
    tryLoad();
  }).then((ok) => {
    if (!ok) loading = null; // allow a later retry
    return ok;
  });
  return loading;
}

export interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  orderId: string;
  amountPaise: number;
  name: string;
  description: string;
  image?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  themeColor?: string;
  notes?: Record<string, string | number>;
  /** Closes the checkout after this long, e.g. before a slot hold expires. */
  timeoutSeconds?: number;
}

export type RazorpayOutcome =
  | { status: "paid"; response: RazorpaySuccess }
  /** Closed without paying. `lastError` is set when an attempt failed first. */
  | { status: "dismissed"; lastError?: string }
  | { status: "failed"; reason: string };

// Opens the Razorpay popup and resolves once the customer pays or closes it.
// A failed attempt does not end it: Razorpay keeps the window open so the
// customer can retry, and treating the first failure as final used to cancel
// an order the customer could still go on to pay for.
export function openRazorpayCheckout(opts: RazorpayCheckoutOptions): Promise<RazorpayOutcome> {
  return new Promise((resolve) => {
    const Razorpay = (window as any).Razorpay;
    if (!Razorpay) return resolve({ status: "failed", reason: "Payment gateway not loaded" });
    let settled = false;
    let lastError: string | undefined;
    const done = (o: RazorpayOutcome) => { if (!settled) { settled = true; resolve(o); } };
    const rzp = new Razorpay({
      key: opts.key,
      order_id: opts.orderId,
      amount: opts.amountPaise,
      currency: "INR",
      name: opts.name,
      description: opts.description,
      image: opts.image,
      prefill: opts.prefill,
      notes: opts.notes,
      timeout: opts.timeoutSeconds,
      theme: opts.themeColor ? { color: opts.themeColor } : undefined,
      handler: (response: RazorpaySuccess) => done({ status: "paid", response }),
      modal: { ondismiss: () => done(lastError ? { status: "dismissed", lastError } : { status: "dismissed" }) },
    });
    rzp.on?.("payment.failed", (r: any) => { lastError = r?.error?.description || "Payment failed"; });
    rzp.open();
  });
}
