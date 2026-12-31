// Alerts the astrologer that a customer is waiting in chat: a short chime,
// and a browser notification when the dashboard tab is in the background.
// The notification needs the astrologer's permission, asked from a button
// (browsers ignore a permission request that isn't from a click).

type Perm = "granted" | "denied" | "default" | "unsupported";

export function notificationPermission(): Perm {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as Perm;
}

export async function askNotificationPermission(): Promise<Perm> {
  if (notificationPermission() === "unsupported") return "unsupported";
  try {
    return (await Notification.requestPermission()) as Perm;
  } catch {
    return notificationPermission();
  }
}

let audio: AudioContext | null = null;

/** Two soft tones. Silent if the browser hasn't allowed sound yet. */
export function playChime() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    const ctx = audio;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    [660, 880].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch {
    /* no sound is fine */
  }
}

/** Chime, plus a notification if the tab is hidden and permission was given. */
export function alertCustomerWaiting(customer: string, again = false) {
  playChime();
  if (notificationPermission() !== "granted" || !document.hidden) return;
  try {
    const n = new Notification(again ? `${customer} is still waiting in chat` : `${customer} is waiting in chat`, {
      body: "Open your Ishavya dashboard to join.",
      tag: "ishavya-customer-waiting",
    });
    n.onclick = () => { window.focus(); n.close(); };
  } catch {
    /* some browsers only allow notifications from a service worker */
  }
}
