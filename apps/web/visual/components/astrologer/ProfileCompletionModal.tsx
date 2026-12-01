import React from "react";
import { Check, X } from "lucide-react";
import { MAROON, SERIF } from "@nakshra/shared-config/theme";
import type { AstroProfileState } from "./ProfileSettingsTab";

interface ProfileCompletionModalProps {
  profile: AstroProfileState;
  setProfile: React.Dispatch<React.SetStateAction<AstroProfileState>>;
  presetAvatars: string[];
  onClose: () => void;
  onSave: () => void;
}

export const ProfileCompletionModal: React.FC<ProfileCompletionModalProps> = ({
  profile,
  setProfile,
  presetAvatars,
  onClose,
  onSave,
}) => (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
    <div className="bg-[#FAF6F0] w-full max-w-2xl rounded-3xl border border-amber-900/20 shadow-2xl p-6 sm:p-8 space-y-6 relative max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between pb-4 border-b border-amber-900/15">
        <div>
          <h2 className="text-lg font-bold text-[#5B1F24]" style={{ fontFamily: SERIF }}>
            Complete Astrologer Profile
          </h2>
          <p className="text-xs text-amber-900/70">
            Fill out your professional credentials to appear live in the User Consult Directory.
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl bg-amber-900/10 hover:bg-amber-900/20 text-[#5B1F24]"
        >
          <X size={18} />
        </button>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#5B1F24] mb-2">Profile Photo</label>
        <div className="flex items-center gap-3 flex-wrap">
          {presetAvatars.map((imgUrl, idx) => (
            <button
              key={idx}
              type="button"
              disabled
              className={`w-14 h-14 rounded-2xl overflow-hidden border-2 transition-all cursor-not-allowed ${
                profile.avatar === imgUrl ? "border-amber-500 shadow-md" : "border-amber-900/10 opacity-45"
              }`}
            >
              <img src={imgUrl} alt="Avatar" className="w-full h-full object-cover" loading="lazy" decoding="async" />
            </button>
          ))}
          {profile.avatar && !presetAvatars.includes(profile.avatar) && (
            <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-amber-500 shadow-md cursor-not-allowed">
              <img src={profile.avatar} alt="Uploaded Avatar" className="w-full h-full object-cover" loading="lazy" decoding="async" />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Full Name</label>
          <input
            type="text"
            value={profile.name}
            readOnly
            disabled
            className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
            placeholder="e.g. Acharya Devrat Sharma"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
            <label className="block text-xs font-bold text-[#5B1F24] mb-1">Fee per 30-minute slot (₹)</label>
            <input
              type="number"
              value={profile.consultationFee}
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
              readOnly
              disabled
              className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Professional Title</label>
          <input
            type="text"
            value={profile.title}
            readOnly
            disabled
            className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
            placeholder="e.g. Senior Vedic Jyotish & Prashna Kundali Master"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#5B1F24] mb-1">Primary Specialty</label>
            <input
              type="text"
              value={profile.specialty}
              readOnly
              disabled
              className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
              placeholder="e.g. Vedic Kundali, Gemstone Remedies"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5B1F24] mb-1">Languages Spoken</label>
            <input
              type="text"
              value={profile.languages}
              readOnly
              disabled
              className="w-full h-11 px-3.5 rounded-xl text-xs bg-[#FAF6F0] border border-amber-900/15 text-[#7A6A58] outline-none cursor-not-allowed"
              placeholder="e.g. Hindi, English, Sanskrit"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Bio & Practice Summary</label>
          <textarea
            rows={3}
            value={profile.bio === "PENDING_WIZARD_COMPLETION" ? "" : profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            className="w-full p-3.5 rounded-xl text-xs bg-white border border-amber-900/15 text-[#4A3E31] outline-none focus:border-[#5B1F24] leading-relaxed"
            placeholder="Describe your experience, credentials, and astrological guidance style..."
          />
        </div>
      </div>

      <div className="pt-4 border-t border-amber-900/15 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-900/10 text-amber-900"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all flex items-center gap-2"
          style={{ background: `linear-gradient(135deg, ${MAROON}, #7A2A30)` }}
        >
          <Check size={14} />
          <span>Save & Publish Profile Live</span>
        </button>
      </div>
    </div>
  </div>
);
