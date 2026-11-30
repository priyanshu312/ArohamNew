import React from "react";
import { MAROON, SERIF } from "@nakshra/shared-config/theme";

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
}

interface ProfileSettingsTabProps {
  profile: AstroProfileState;
  setProfile: React.Dispatch<React.SetStateAction<AstroProfileState>>;
  onSave: () => void;
}

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({
  profile,
  setProfile,
  onSave,
}) => (
  <div className="p-6 sm:p-8 space-y-6 max-w-3xl mx-auto w-full overflow-y-auto">
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-xl font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
          Astrologer Profile Settings
        </h2>
        <p className="text-xs text-amber-900/70">
          Update your qualifications, bio, and consultation profile.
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

    <div className="p-6 rounded-3xl bg-white border border-amber-900/15 space-y-4 shadow-xs">
      <div>
        <label className="block text-xs font-bold text-[#5B1F24] mb-1">Full Name</label>
        <input
          type="text"
          value={profile.name}
          readOnly
          disabled
          className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Per-Minute Rate (₹/min)</label>
          <input
            type="number"
            value={profile.pricePerMin}
            readOnly
            disabled
            className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] font-bold outline-none cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Experience (Years)</label>
          <input
            type="number"
            value={profile.experience}
            onChange={(e) => setProfile((p) => ({ ...p, experience: e.target.value }))}
            className="w-full h-11 px-3.5 rounded-xl text-xs bg-amber-50/50 border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#5B1F24] mb-1">Title Badge</label>
        <input
          type="text"
          value={profile.title}
          onChange={(e) => setProfile((p) => ({ ...p, title: e.target.value }))}
          className="w-full h-11 px-3.5 rounded-xl text-xs bg-amber-50/50 border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24]"
        />
      </div>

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
