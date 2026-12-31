import React, { useEffect, useRef } from "react";
import { MAROON, SERIF } from "@ishavya/shared-config/theme";
import { ASTROLOGY_METHODS, CONSULTATION_LANGUAGES, CONSULTATION_TOPICS } from "@/config/astrologyServices";
import { useProfileEditor, type ProfileChange } from "@/features/astrologer/useProfileEditor";
import { PROFILE_LIMITS } from "@/features/astrologer/profileRules";
import { ListingChecklist } from "./ListingChecklist";

export interface AstroProfileState {
  name: string;
  email: string;
  phone: string;
  dob: string;
  title: string;
  experience: string;
  specialty: string;
  languages: string;
  degree: string;
  bio: string;
  avatar: string;
  pricePerMin: string;
  consultationFee: string;
}

interface ProfileSettingsTabProps {
  profile: AstroProfileState;
  onboardingApp?: any;
  /** Opens the Booking Slots tab (from the "Add slots" step). */
  onGoToSlots?: () => void;
}

const LOCKED_INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed";
const INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl text-xs bg-amber-50/50 border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24]";
const CARD_CLASS = "p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs";
const HEADING_CLASS = "text-xs font-extrabold uppercase tracking-wider text-[#5B1F24]";
const LABEL_CLASS = "block text-xs font-bold text-[#5B1F24] mb-1";

const ReadOnlyField: React.FC<{ label: string; value: string; bold?: boolean }> = ({ label, value, bold }) => (
  <div>
    <label className={LABEL_CLASS}>{label}</label>
    <input
      type="text"
      value={value || "Not provided"}
      readOnly
      disabled
      className={`${LOCKED_INPUT_CLASS}${bold ? " font-bold" : ""}`}
    />
  </div>
);

/** "Waiting for review" or "Not approved: <reason>" next to a reviewed field. */
const ReviewStatus: React.FC<{ pending?: ProfileChange; rejected?: ProfileChange }> = ({ pending, rejected }) => {
  if (pending) {
    return (
      <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
        Waiting for review
      </span>
    );
  }
  if (rejected) {
    return (
      <span className="ml-2 px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-800 text-[10px] font-bold">
        Not approved{rejected.reason ? `: ${rejected.reason}` : ""}
      </span>
    );
  }
  return null;
};

const Chips: React.FC<{
  options: readonly string[];
  selected: string[];
  onToggle: (v: string) => void;
}> = ({ options, selected, onToggle }) => (
  <div className="flex flex-wrap gap-2">
    {options.map((opt) => {
      const on = selected.includes(opt);
      return (
        <button
          key={opt}
          type="button"
          onClick={() => onToggle(opt)}
          aria-pressed={on}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${on
            ? "bg-[#5B1F24] text-white"
            : "bg-[#FAF6F0] text-amber-950/70 hover:bg-amber-100 border border-[#5B1F24]/10"}`}
        >
          {on ? "− " : "+ "}{opt}
        </button>
      );
    })}
  </div>
);

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({ profile, onboardingApp, onGoToSlots }) => {
  const ed = useProfileEditor();
  const { form } = ed;
  const messageRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLTextAreaElement>(null);

  // Save buttons sit at the top and the bottom; show the result wherever the
  // astrologer is.
  useEffect(() => {
    if (ed.error || ed.notice) messageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [ed.error, ed.notice]);

  const bioLength = form.bio.trim().length;
  const [bioMin, bioMax] = PROFILE_LIMITS.bio;
  const bioPending = ed.pendingFor("bio");
  const saveButton = (
    <button
      onClick={ed.save}
      disabled={ed.saving || !ed.dirty}
      title={!ed.dirty ? "Change something to save" : undefined}
      className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
    >
      {ed.saving ? "Saving…" : ed.dirty ? "Save changes" : "No changes to save"}
    </button>
  );

  const mobile = onboardingApp?.mobile || profile.phone;
  const email = onboardingApp?.email || profile.email;
  const gender = onboardingApp?.gender || "";
  const dob = onboardingApp?.dob || onboardingApp?.date_of_birth || profile.dob || "";
  const city = onboardingApp?.address?.city || onboardingApp?.city || "";
  // Methods, topics and languages that are no longer offered still show, so
  // saving doesn't silently drop them.
  const withExtra = (base: readonly string[], chosen: string[]) => [...base, ...chosen.filter((c) => !base.includes(c))];

  if (ed.loading) {
    return <div className="p-8 text-xs text-amber-900/70">Loading your profile…</div>;
  }

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-4xl mx-auto w-full overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
            Astrologer Profile Settings
          </h2>
          <p className="text-xs text-amber-900/70">
            Changes to your photo, name, bio, title, experience, methods, topics and languages are reviewed by Ishavya
            before customers see them. Your fee changes straight away.
          </p>
        </div>
        {saveButton}
      </div>

      <ListingChecklist
        bioPending={!!bioPending}
        onGo={(tab) => (tab === "slots" ? onGoToSlots?.() : bioRef.current?.focus())}
      />

      <div ref={messageRef} className="space-y-2 scroll-mt-24">
        {ed.error && (
          <p role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">{ed.error}</p>
        )}
        {ed.notice && (
          <p role="status" className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">{ed.notice}</p>
        )}
      </div>

      {/* About you: the bio, the first thing customers read */}
      <div className={CARD_CLASS}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={HEADING_CLASS}>
            <label htmlFor="astroBioEdit">About you (your bio)</label>
            <ReviewStatus pending={bioPending} rejected={ed.rejectedFor("bio")} />
          </h3>
          <span className={`text-[11px] font-bold ${bioLength < bioMin ? "text-amber-800" : "text-emerald-700"}`}>
            {bioLength < bioMin ? `${bioLength} / ${bioMin} characters minimum` : `${bioLength} / ${bioMax.toLocaleString("en-IN")} characters`}
          </span>
        </div>
        <p className="text-[11px] text-amber-900/70">
          Customers read this on your profile before they book. Say how you learned, what you focus on and how a
          consultation with you goes.
        </p>
        <textarea
          id="astroBioEdit"
          ref={bioRef}
          rows={Math.min(16, Math.max(7, Math.ceil(form.bio.length / 80) + 1))}
          maxLength={bioMax}
          value={form.bio}
          placeholder="e.g. I learned Vedic astrology from my guru in Varanasi and have practised for 12 years…"
          onChange={(e) => ed.update({ bio: e.target.value })}
          className="w-full p-4 rounded-2xl text-sm bg-amber-50/50 border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24] leading-relaxed"
        />
        {bioPending && ed.live.bio && (
          <details className="text-[11px] text-amber-900/80">
            <summary className="cursor-pointer font-bold text-[#5B1F24]">Customers see your current bio until the new one is approved</summary>
            <p className="mt-2 p-3 rounded-xl bg-[#FAF6F0] border border-amber-900/10 whitespace-pre-line leading-relaxed">{ed.live.bio}</p>
          </details>
        )}
      </div>

      {/* Photo */}
      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-xs">
        {form.avatar_url ? (
          <img
            src={form.avatar_url}
            alt={form.full_name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-[#C8A044] shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-[#FAF6F0] border border-amber-900/15 flex items-center justify-center text-sm font-bold text-[#5B1F24] shrink-0">
            {(form.full_name || "A").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center">
            <h3 className="text-base font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>{form.full_name}</h3>
            <ReviewStatus pending={ed.pendingFor("avatar_url")} rejected={ed.rejectedFor("avatar_url")} />
          </div>
          <label className="inline-block px-4 py-2 rounded-xl bg-[#FAF6F0] border border-amber-900/15 text-xs font-bold text-[#5B1F24] cursor-pointer hover:bg-amber-100">
            Change photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => ed.choosePhoto(e.target.files?.[0] || null)}
            />
          </label>
          <p className="text-[11px] text-amber-900/60">A clear, recent photo of you, face visible. Reviewed before it goes live.</p>
        </div>
      </div>

      {/* Public profile */}
      <div className={CARD_CLASS}>
        <h3 className={HEADING_CLASS}>Public profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>
              Display name <ReviewStatus pending={ed.pendingFor("full_name")} rejected={ed.rejectedFor("full_name")} />
            </label>
            <input className={INPUT_CLASS} value={form.full_name} maxLength={PROFILE_LIMITS.name[1]}
              onChange={(e) => ed.update({ full_name: e.target.value })} />
          </div>
          <div>
            <label className={LABEL_CLASS}>
              Title <ReviewStatus pending={ed.pendingFor("title")} rejected={ed.rejectedFor("title")} />
            </label>
            <input className={INPUT_CLASS} value={form.title} maxLength={PROFILE_LIMITS.title[1]} placeholder="e.g. Vedic Astrologer"
              onChange={(e) => ed.update({ title: e.target.value })} />
          </div>
          <div>
            <label className={LABEL_CLASS}>
              Experience (years) <ReviewStatus pending={ed.pendingFor("experience_years")} rejected={ed.rejectedFor("experience_years")} />
            </label>
            <input className={INPUT_CLASS} type="number" min={PROFILE_LIMITS.experience[0]} max={PROFILE_LIMITS.experience[1]} step={1} value={form.experience_years}
              onChange={(e) => ed.update({ experience_years: e.target.value })} />
          </div>
        </div>
        <div>
          <label className={LABEL_CLASS}>
            Methods you practise <ReviewStatus pending={ed.pendingFor("specialties")} rejected={ed.rejectedFor("specialties")} />
          </label>
          <Chips options={withExtra(ASTROLOGY_METHODS, form.specialties)} selected={form.specialties}
            onToggle={(v) => ed.toggle("specialties", v)} />
        </div>
        <div>
          <label className={LABEL_CLASS}>
            Topics you help with <ReviewStatus pending={ed.pendingFor("topics")} rejected={ed.rejectedFor("topics")} />
          </label>
          <Chips options={withExtra(CONSULTATION_TOPICS, form.topics)} selected={form.topics}
            onToggle={(v) => ed.toggle("topics", v)} />
        </div>
        <div>
          <label className={LABEL_CLASS}>
            Languages <ReviewStatus pending={ed.pendingFor("languages")} rejected={ed.rejectedFor("languages")} />
          </label>
          <Chips options={withExtra(CONSULTATION_LANGUAGES, form.languages)} selected={form.languages}
            onToggle={(v) => ed.toggle("languages", v)} />
        </div>
      </div>

      {/* Fee */}
      <div className={CARD_CLASS}>
        <h3 className={HEADING_CLASS}>Consultation fee</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Fee per 30-minute slot (₹)</label>
            <input className={INPUT_CLASS} type="number" min={PROFILE_LIMITS.fee[0]} max={PROFILE_LIMITS.fee[1]} step={1} value={form.consultation_fee}
              onChange={(e) => ed.update({ consultation_fee: e.target.value })} />
          </div>
          <p className="text-[11px] text-amber-900/70 self-end pb-2">
            You receive 70% of what the customer pays. Changes apply to new bookings straight away.
          </p>
        </div>
        <div className="flex justify-end">{saveButton}</div>
      </div>

      {/* Personal & Contact Details */}
      <div className={CARD_CLASS}>
        <h3 className={HEADING_CLASS}>Personal & Contact Details</h3>
        <p className="text-[11px] text-amber-900/60">To change these, email support@ishavya.com.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ReadOnlyField label="Full Legal Name" value={onboardingApp?.full_name || profile.name} />
          <ReadOnlyField label="Email Address" value={email} />
          <ReadOnlyField label="Mobile Number" value={mobile} />
          <ReadOnlyField label="Gender" value={gender} />
          <ReadOnlyField label="Date of Birth" value={dob} />
          <ReadOnlyField label="City / Town" value={city} />
        </div>
      </div>

      {/* Lineage & Qualifications */}
      {(onboardingApp?.achievements || onboardingApp?.background_description || profile.degree) && (
        <div className={CARD_CLASS}>
          <h3 className={HEADING_CLASS}>Lineage & Qualifications</h3>
          {onboardingApp?.achievements ? (
            <div>
              <label className={LABEL_CLASS}>Qualifications & Lineage</label>
              <textarea
                rows={3}
                value={onboardingApp.achievements}
                readOnly
                disabled
                className="w-full p-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed leading-relaxed"
              />
            </div>
          ) : (
            <ReadOnlyField label="Highest Degree" value={profile.degree} />
          )}
          {onboardingApp?.background_description && onboardingApp.background_description.trim() !== ed.live.bio.trim() && (
            <div>
              <label className={LABEL_CLASS}>Background & Practice Summary</label>
              <textarea
                rows={3}
                value={onboardingApp.background_description}
                readOnly
                disabled
                className="w-full p-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed leading-relaxed"
              />
            </div>
          )}
        </div>
      )}

      {/* Identity & Banking */}
      {onboardingApp && (
        <div className={CARD_CLASS}>
          <h3 className={HEADING_CLASS}>Identity & Banking Details (Verified / Masked)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ReadOnlyField label="Government ID Number" value={onboardingApp.aadhaar_number || ""} />
            <ReadOnlyField label="PAN Card Number" value={onboardingApp.pan_number || ""} />
            <ReadOnlyField label="Bank Account Holder Name" value={onboardingApp.bank_account_holder_name || ""} />
            <ReadOnlyField label="Bank Account Number" value={onboardingApp.bank_account_number || ""} />
            <ReadOnlyField label="Bank IFSC Code" value={onboardingApp.bank_ifsc || ""} />
          </div>
        </div>
      )}
    </div>
  );
};
