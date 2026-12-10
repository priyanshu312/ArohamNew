import React from "react";
import { MAROON, SERIF } from "@ishavya/shared-config/theme";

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
  setProfile: React.Dispatch<React.SetStateAction<AstroProfileState>>;
  onboardingApp?: any;
  onSave: () => void;
}

const LOCKED_INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed";

const ReadOnlyField: React.FC<{ label: string; value: string; bold?: boolean }> = ({ label, value, bold }) => (
  <div>
    <label className="block text-xs font-bold text-[#5B1F24] mb-1">{label}</label>
    <input
      type="text"
      value={value || "Not provided"}
      readOnly
      disabled
      className={`${LOCKED_INPUT_CLASS}${bold ? " font-bold" : ""}`}
    />
  </div>
);

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({
  profile,
  setProfile,
  onboardingApp,
  onSave,
}) => {
  const avatarSrc = profile.avatar || onboardingApp?.profile_picture_url || "";
  const displayName = onboardingApp?.display_name || profile.name;
  const mobile = onboardingApp?.mobile || profile.phone;
  const email = onboardingApp?.email || profile.email;
  const gender = onboardingApp?.gender || "";
  const dob = onboardingApp?.dob || onboardingApp?.date_of_birth || profile.dob || "";
  const city = onboardingApp?.address?.city || onboardingApp?.city || "";
  const specialties = Array.isArray(onboardingApp?.primary_expertise) && onboardingApp.primary_expertise.length > 0
    ? onboardingApp.primary_expertise.join(", ")
    : profile.specialty;
  const languages = Array.isArray(onboardingApp?.languages) && onboardingApp.languages.length > 0
    ? onboardingApp.languages.join(", ")
    : profile.languages;

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-4xl mx-auto w-full overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
            Astrologer Profile Settings
          </h2>
          <p className="text-xs text-amber-900/70">
            View all your verified onboarding details, rates, and update your public bio.
          </p>
        </div>
        <button
          onClick={onSave}
          className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all"
          style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
        >
          Save Profile Changes
        </button>
      </div>

      {/* Identity Header */}
      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-xs">
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={profile.name}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-[#C8A044] shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F0] border border-amber-900/15 flex items-center justify-center text-sm font-bold text-[#5B1F24] shrink-0">
            {(profile.name || "A").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
              {profile.name}
            </h3>
            {onboardingApp?.application_number && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100/70 border border-[#C8A044]/40 text-[#5B1F24] font-mono text-[10px] font-bold">
                {onboardingApp.application_number}
              </span>
            )}
            {onboardingApp?.status && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase">
                {onboardingApp.status}
              </span>
            )}
          </div>
          <p className="text-xs text-amber-900/70">
            {email || "No email"} • {mobile || "No mobile"}
          </p>
        </div>
      </div>

      {/* Personal & Contact Details */}
      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B1F24]">
          Personal & Contact Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ReadOnlyField label="Full Legal Name" value={profile.name} />
          <ReadOnlyField label="Display Name (On Platform)" value={displayName} />
          <ReadOnlyField label="Email Address" value={email} />
          <ReadOnlyField label="Mobile Number" value={mobile} />
          <ReadOnlyField label="Gender" value={gender} />
          <ReadOnlyField label="Date of Birth" value={dob} />
          <ReadOnlyField label="City / Town" value={city} />
        </div>
      </div>

      {/* Professional Expertise & Rates */}
      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B1F24]">
          Expertise & Consultation Rates
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ReadOnlyField label="Per-Minute Rate (₹/min)" value={profile.pricePerMin ? `₹${profile.pricePerMin}/min` : ""} bold />
          <ReadOnlyField label="Fee per 30-minute slot (₹)" value={profile.consultationFee ? `₹${profile.consultationFee}/30 min` : ""} bold />
          <ReadOnlyField label="Experience (Years)" value={profile.experience ? `${profile.experience} Years` : ""} />
        </div>
        <ReadOnlyField label="Title Badge" value={profile.title} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ReadOnlyField label="Primary Specializations" value={specialties} />
          <ReadOnlyField label="Languages Spoken" value={languages} />
        </div>
      </div>

      {/* Lineage & Qualifications */}
      {(onboardingApp?.achievements || onboardingApp?.background_description || profile.degree) && (
        <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B1F24]">
            Lineage & Qualifications
          </h3>
          {onboardingApp?.achievements ? (
            <div>
              <label className="block text-xs font-bold text-[#5B1F24] mb-1">Qualifications & Lineage</label>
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
          {onboardingApp?.background_description && (
            <div>
              <label className="block text-xs font-bold text-[#5B1F24] mb-1">Background & Practice Summary</label>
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
        <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B1F24]">
            Identity & Banking Details (Verified / Masked)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ReadOnlyField label="Government ID Number" value={onboardingApp.aadhaar_number || ""} />
            <ReadOnlyField label="PAN Card Number" value={onboardingApp.pan_number || ""} />
            <ReadOnlyField label="Bank Account Holder Name" value={onboardingApp.bank_account_holder_name || ""} />
            <ReadOnlyField label="Bank Account Number" value={onboardingApp.bank_account_number || ""} />
            <ReadOnlyField label="Bank IFSC Code" value={onboardingApp.bank_ifsc || ""} />
          </div>
        </div>
      )}

      {/* Editable Bio */}
      <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Bio & Vedic Practice Summary</label>
          <textarea
            rows={4}
            value={profile.bio === "PENDING_WIZARD_COMPLETION" ? "" : profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            className="w-full p-3.5 rounded-xl text-xs bg-amber-50/50 border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24] leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
};
