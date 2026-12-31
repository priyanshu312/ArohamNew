import { useEffect, useState } from "react";
import { supabase } from "@ishavya/shared-services";
import { api } from "@ishavya/shared-api";
import { MAROON, SERIF } from "@ishavya/shared-config/theme";
import { CalendarClock, Crown, Copy, Trash2, Users } from "lucide-react";
import { formatSlotRange, mergeConsecutiveSlots } from "@/features/consult/slotTime";
import { useSetListing, type Listing } from "@/features/astrologer/useListing";

// Weekly availability for paid 30-minute slots. Stored on astrologers.weekly_slots
// as {"mon": ["10:00", "10:30"], ...} in IST; the backend turns that into
// dated slots for the next two weeks (backend/services/slotBookings.js).

const DAYS: { key: string; label: string; full: string }[] = [
  { key: "mon", label: "Mon", full: "Monday" }, { key: "tue", label: "Tue", full: "Tuesday" },
  { key: "wed", label: "Wed", full: "Wednesday" }, { key: "thu", label: "Thu", full: "Thursday" },
  { key: "fri", label: "Fri", full: "Friday" }, { key: "sat", label: "Sat", full: "Saturday" },
  { key: "sun", label: "Sun", full: "Sunday" },
];

const cleanWeek = (w: Record<string, string[]>) =>
  Object.fromEntries(DAYS.map(d => [d.key, [...new Set(w[d.key] || [])].sort()]).filter(([, v]) => v.length));

/** What the astrologer is told after saving, depending on what still keeps them off the site. */
function savedText(listing?: Listing | null) {
  if (!listing) return "Saved. Customers see these slots for the next two weeks.";
  if (listing.live) return "Saved. Customers can now see you and book these slots for the next two weeks.";
  if (listing.missing.includes("bio")) return "Saved. Customers will see you once your bio is written and approved (Profile tab).";
  if (listing.missing.includes("approval")) return "Saved. Customers will see you once your application is approved.";
  if (listing.missing.includes("blocked")) return "Saved. Your profile is paused, so customers can't see you. Please email support@ishavya.com.";
  return "Saved.";
}

const ALL_TIMES = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

const BANDS = [
  { label: "Morning", from: "06:00", to: "12:00" },
  { label: "Afternoon", from: "12:00", to: "17:00" },
  { label: "Evening", from: "17:00", to: "22:00" },
  { label: "Night", from: "22:00", to: "24:00" },
  { label: "Early morning", from: "00:00", to: "06:00" },
];

const label12 = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export function SlotAvailabilityPanel({ astrologerId }: { astrologerId: string }) {
  const [weekly, setWeekly] = useState<Record<string, string[]>>({});
  const [savedWeek, setSavedWeek] = useState("{}");
  const setListing = useSetListing();
  const [day, setDay] = useState("mon");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // The astrologer's own profile. (The public list used before only
        // has astrologers customers can see, and an astrologer with no
        // slots isn't one of them.)
        let data: any = null;
        try {
          const res: any = await api("/admin/onboarding/profile");
          data = res?.astrologer || null;
          setListing(res?.listing);
        } catch {}
        if (!data) {
          const sbRes = await supabase.from("astrologers")
            .select("consultation_fee, weekly_slots").eq("id", astrologerId).maybeSingle();
          data = sbRes.data;
        }
        if (!cancelled && data) {
          const w = data.weekly_slots && typeof data.weekly_slots === "object" ? data.weekly_slots : {};
          setWeekly(w);
          setSavedWeek(JSON.stringify(cleanWeek(w)));
        }
      } catch (e) {}
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [astrologerId]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api(`/consult/astrologers/${astrologerId}/bookings`, { timeoutMs: 45000 });
        setBookings(data.bookings || []);
      } catch (e) {}
    };
    load();
    const poll = setInterval(load, 60000);
    return () => clearInterval(poll);
  }, [astrologerId]);

  const selected = new Set(weekly[day] || []);
  const setDayTimes = (d: string, times: string[]) =>
    setWeekly(prev => ({ ...prev, [d]: [...new Set(times)].sort() }));
  const toggle = (t: string) =>
    setDayTimes(day, selected.has(t) ? [...selected].filter(x => x !== t) : [...selected, t]);
  const copyToAll = () =>
    setWeekly(prev => Object.fromEntries(DAYS.map(d => [d.key, [...(prev[day] || [])]])));
  const totalPerWeek = DAYS.reduce((n, d) => n + (weekly[d.key]?.length || 0), 0);
  const dirty = JSON.stringify(cleanWeek(weekly)) !== savedWeek;
  const dayName = DAYS.find(d => d.key === day)?.full || "";

  const save = async () => {
    setMessage(null);
    if (totalPerWeek === 0) {
      setMessage({ ok: false, text: "Mark at least one slot a week. Customers can only find and book you when you have open slots." });
      return;
    }
    setSaving(true);
    const cleaned = cleanWeek(weekly);
    try {
      const res: any = await api("/admin/onboarding/profile", {
        method: "PUT",
        body: JSON.stringify({ weekly_slots: cleaned }),
      });
      const w = res?.astrologer?.weekly_slots && typeof res.astrologer.weekly_slots === "object" ? res.astrologer.weekly_slots : cleaned;
      setWeekly(w);
      setSavedWeek(JSON.stringify(cleanWeek(w)));
      setListing(res?.listing);
      setMessage({ ok: true, text: savedText(res?.listing) });
    } catch (err: any) {
      setMessage({ ok: false, text: `Could not save: ${err?.message || "Please try again"}` });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-8 text-center text-xs text-amber-900/60">Loading your slots…</p>;

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-4xl mx-auto w-full overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Booking Slots</h2>
          <p className="text-xs text-amber-900/70">Mark the half-hour slots you are available each week (IST). Seekers pay your fee to book one.</p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && !saving && <span className="text-[11px] font-bold text-amber-800">Unsaved changes</span>}
          <button
            onClick={save}
            disabled={saving || !dirty}
            className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
          >
            {saving ? "Saving…" : "Save Slots"}
          </button>
        </div>
      </div>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={`p-3 rounded-xl text-xs font-semibold border ${message.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`}>
          {message.text}
        </p>
      )}

      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
        <p className="text-[11px] text-amber-900/70">
          This is your <b>weekly</b> pattern: the days below repeat every week, they aren't dates.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map(d => {
            // The count used to sit right after the day ("Mon 3") and read like
            // a date. It is a second, labelled line now.
            const n = weekly[d.key]?.length || 0;
            return (
              <button
                key={d.key}
                onClick={() => setDay(d.key)}
                aria-pressed={day === d.key}
                aria-label={`${d.full}: ${n} slot${n === 1 ? "" : "s"}`}
                className={`min-w-[64px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors flex flex-col items-center leading-tight ${day === d.key ? "text-white border-transparent" : "bg-white text-[#5B1F24] border-amber-900/15 hover:bg-amber-50"}`}
                style={day === d.key ? { background: MAROON } : {}}
              >
                <span>{d.label}</span>
                <span className={`text-[9px] font-semibold ${day === d.key ? "text-amber-200" : n ? "text-amber-700" : "text-amber-900/40"}`}>
                  {n ? `${n} slot${n === 1 ? "" : "s"}` : "off"}
                </span>
              </button>
            );
          })}
        </div>

        <h3 className="text-sm font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>Every {dayName}</h3>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <button onClick={copyToAll} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-50 text-[#5B1F24] border border-amber-900/15 hover:bg-amber-100">
            <Copy size={12} /> Copy {dayName} to every day
          </button>
          <button onClick={() => setDayTimes(day, [])} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white text-red-700 border border-red-200 hover:bg-red-50">
            <Trash2 size={12} /> Clear {dayName}
          </button>
          <span className="text-amber-900/60 ml-auto">{totalPerWeek} slot{totalPerWeek === 1 ? "" : "s"} a week</span>
        </div>

        {BANDS.map(band => (
          <div key={band.label}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900/50 mb-1.5">{band.label}</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {ALL_TIMES.filter(t => t >= band.from && t < band.to).map(t => (
                <button
                  key={t}
                  onClick={() => toggle(t)}
                  className={`py-2 rounded-lg text-[11px] font-bold border transition-colors ${selected.has(t) ? "bg-amber-500 text-white border-amber-500" : "bg-white text-[#4A3E31] border-amber-900/15 hover:bg-amber-50"}`}
                >
                  {label12(t)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-3 shadow-xs">
        <h3 className="text-sm font-bold text-[#5B1F24] flex items-center gap-2" style={{ fontFamily: SERIF }}>
          <Users size={15} className="text-amber-600" /> Upcoming booked slots
        </h3>
        {bookings.length === 0 ? (
          <p className="text-xs text-amber-900/60">No bookings yet.</p>
        ) : (
          <ul className="divide-y divide-amber-900/10">
            {mergeConsecutiveSlots(
              bookings.map((b) => ({ ...b, start: b.slotStart, end: b.slotEnd })),
              (a: any, b: any) => (a.userId && b.userId ? a.userId === b.userId : a.seekerName === b.seekerName),
            ).map((b: any) => (
              <li key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#4A3E31]">
                  <CalendarClock size={14} className="text-amber-600" />
                  {formatSlotRange(b.start, b.end)}
                  {b.count > 1 ? ` · ${b.count * 30} min` : ""}
                </span>
                <span className="font-bold text-[#5B1F24]">{b.seekerName}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-amber-900/60">When a slot starts, the seeker's chat request arrives in your Live Workstation queue.</p>
      </div>
    </div>
  );
}
