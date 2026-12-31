// "Customers can see you" or the list of what is still missing, with a button
// to the tab that fixes each item. Shown on the dashboard overview and at the
// top of the Profile tab. The rule itself is the backend's listingStatus:
// approved, not blocked, a bio, and at least one weekly slot.
import React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { SERIF } from "@ishavya/shared-config/theme";
import { useListing, type ListingNeed } from "@/features/astrologer/useListing";

type Tab = "profile" | "slots";

const STEPS: { need: ListingNeed; done: string; todo: string; tab?: Tab; action?: string }[] = [
  { need: "approval", done: "Application approved", todo: "Your application is being reviewed" },
  { need: "bio", done: "Bio written", todo: "Write a bio of at least 150 characters", tab: "profile", action: "Write bio" },
  { need: "slots", done: "Weekly slots marked", todo: "Mark at least one weekly slot", tab: "slots", action: "Add slots" },
];

export const ListingChecklist: React.FC<{
  onGo: (tab: Tab) => void;
  /** A bio is written but waiting for an admin's review. */
  bioPending?: boolean;
  /** Hide the card once everything is done (the overview); the Profile tab keeps a one-line confirmation. */
  hideWhenLive?: boolean;
}> = ({ onGo, bioPending, hideWhenLive }) => {
  const { data: listing } = useListing();
  if (!listing) return null;

  if (listing.missing.includes("blocked")) {
    return (
      <div role="status" className="p-4 rounded-3xl bg-red-50 border border-red-200 text-xs text-red-900 font-semibold">
        Your profile is paused and hidden from customers. Please email support@ishavya.com.
      </div>
    );
  }

  if (listing.live) {
    if (hideWhenLive) return null;
    return (
      <div role="status" className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center gap-2">
        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
        Customers can see and book you.
      </div>
    );
  }

  return (
    <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-400/20 to-amber-500/10 border border-amber-500/30 space-y-3 shadow-xs">
      <div>
        <h3 className="font-bold text-sm text-[#5B1F24]" style={{ fontFamily: SERIF }}>
          Customers can't see you yet
        </h3>
        <p className="text-xs text-amber-900/70 mt-0.5">Finish these and your profile appears on the Consult page.</p>
      </div>
      <ul className="space-y-2">
        {STEPS.map((s) => {
          const missing = listing.missing.includes(s.need);
          const waiting = missing && s.need === "bio" && bioPending;
          return (
            <li key={s.need} className="flex items-center justify-between gap-3 text-xs">
              <span className={`flex items-center gap-2 font-semibold ${missing ? "text-[#5B1F24]" : "text-emerald-800"}`}>
                {missing ? <Circle size={15} className="text-amber-600 shrink-0" /> : <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
                {waiting ? "Bio written, waiting for Ishavya's review" : missing ? s.todo : s.done}
              </span>
              {missing && !waiting && s.tab && (
                <button
                  type="button"
                  onClick={() => onGo(s.tab!)}
                  className="shrink-0 px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-[#5B1F24] hover:bg-[#7A2A30]"
                >
                  {s.action}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
