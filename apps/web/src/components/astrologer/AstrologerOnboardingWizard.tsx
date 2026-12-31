import React, { useState, useEffect, useRef } from "react";
import * as Select from "@radix-ui/react-select";
import { Sparkles, Phone, User, Award, BookOpen, ShieldCheck, Video, FileText, ChevronRight, ChevronLeft, ChevronDown, Check, Upload, AlertCircle } from "lucide-react";
import { api } from "@ishavya/shared-api";
import { useAuth } from "@ishavya/shared-auth";
import { compressPhoto } from "@/lib/compressPhoto";
import { ASTROLOGY_METHODS, CONSULTATION_LANGUAGES, CONSULTATION_TOPICS } from "@/config/astrologyServices";
import { FEATURE_PER_MINUTE } from "@/config/features";
import { PartnerAgreementDialog } from "./PartnerAgreementDialog";

// The bio customers read on the astrologer's card and profile. Must match
// APPLICATION_BIO in the backend's routes/astrologerOnboarding.js.
const BIO_MIN = 150;
const BIO_MAX = 1000;

interface AstrologerOnboardingWizardProps {
  initialPhone?: string;
  astroId?: string;
  onComplete: (appData: any) => void;
}

const STEPS = [
  { id: 1, label: "Mobile", title: "Mobile Verification", icon: Phone },
  { id: 2, label: "Basic Info", title: "Basic Personal Information", icon: User },
  { id: 3, label: "Expertise", title: "Professional Expertise & Pricing", icon: Award },
  { id: 4, label: "Lineage", title: "Astrological Lineage & Qualifications", icon: BookOpen },
  { id: 5, label: "Photo", title: "Profile Photo Upload", icon: Upload },
  { id: 6, label: "Identity", title: "Identity Verification & Bank Details", icon: ShieldCheck }
];

const EXPERTISE_OPTIONS: readonly string[] = ASTROLOGY_METHODS;
const TOPIC_OPTIONS: readonly string[] = CONSULTATION_TOPICS;
const LANGUAGE_OPTIONS: readonly string[] = CONSULTATION_LANGUAGES;

const GOVT_ID_CONFIG: Record<string, { label: string; placeholder: string; maxLength: number; inputMode: "numeric" | "text"; pattern: RegExp; error: string }> = {
  AADHAAR: { label: "Aadhaar Card Number", placeholder: "Enter 12-digit Aadhaar number", maxLength: 12, inputMode: "numeric", pattern: /^\d{12}$/, error: "Aadhaar number must be exactly 12 digits." },
  PAN: { label: "PAN Card Number", placeholder: "e.g. ABCDE1234F", maxLength: 10, inputMode: "text", pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/, error: "PAN must be 10 characters (e.g. ABCDE1234F)." },
  PASSPORT: { label: "Passport Number", placeholder: "e.g. K1234567", maxLength: 8, inputMode: "text", pattern: /^[A-Z][0-9]{7}$/, error: "Passport must be 8 characters: 1 capital letter followed by 7 digits (e.g. K1234567)." },
  VOTER_ID: { label: "Voter ID (EPIC) Number", placeholder: "e.g. ABC1234567", maxLength: 10, inputMode: "text", pattern: /^[A-Z]{3}[0-9]{7}$/, error: "Voter ID (EPIC) must be 10 characters: 3 letters followed by 7 digits (e.g. ABC1234567)." },
};

function CurvedSelect({
  value,
  onValueChange,
  options,
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger className="w-full flex items-center justify-between bg-[#FFFDF9] border border-amber-900/20 rounded-full px-4 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24] data-[state=open]:border-[#5B1F24] cursor-pointer">
        <Select.Value />
        <Select.Icon>
          <ChevronDown className="w-4 h-4 text-[#5B1F24]/60" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="w-[var(--radix-select-trigger-width)] bg-[#FFFDF9] border border-amber-900/15 rounded-2xl shadow-xl p-1.5 z-50 overflow-hidden"
        >
          <Select.Viewport>
            {options.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#3C3024] cursor-pointer outline-none select-none data-[highlighted]:bg-[#FAF6F0] data-[highlighted]:text-[#5B1F24] data-[state=checked]:bg-[#5B1F24] data-[state=checked]:text-white"
              >
                <Select.ItemText>{opt.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check className="w-3.5 h-3.5" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

export const AstrologerOnboardingWizard: React.FC<AstrologerOnboardingWizardProps> = ({
  initialPhone = "",
  astroId = "",
  onComplete
}) => {
  const { user } = useAuth();
  const signedInName = String(user?.user_metadata?.full_name || "").trim();
  const signedInEmail = String(user?.email || "").trim();

  const draftKey = `Ishavya_astro_wizard_draft_${astroId || "default"}`;
  const readDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const savedDraft = readDraft();

  const verifiedInitialDigits = String(initialPhone || "").replace(/\D/g, "").slice(-10);
  const hasVerifiedDbPhone = verifiedInitialDigits.length === 10;

  const [currentStep, setCurrentStep] = useState<number>(() => {
    const s = Number(savedDraft?.currentStep);
    if (s >= 1 && s <= STEPS.length) return s;
    return hasVerifiedDbPhone ? 2 : 1;
  });

  // Form State
  const [formData, setFormData] = useState(() => ({
    countryCode: "+91",
    mobile: hasVerifiedDbPhone ? verifiedInitialDigits : "",
    otpCode: "",
    otpVerified: hasVerifiedDbPhone,
    otpSent: false,

    fullName: signedInName,
    displayName: "",
    email: signedInEmail,
    gender: "MALE",
    dateOfBirth: "",
    city: "",
    state: "",

    yearsExperience: "5",
    primaryExpertise: ["Vedic Kundali"],
    secondaryExpertise: ["Gemology"],
    languages: ["Hindi", "English"],
    topics: [] as string[],
    pricePerMin: "20",
    consultationFee: "500",
    dailyHours: "4",

    highestDegree: "Jyotish Acharya",
    institutionName: "",
    yearOfPassing: "2018",
    learnedFrom: "",
    backgroundDescription: "",

    govtIdType: "AADHAAR",
    aadhaarNumber: "",
    panNumber: "",
    bankAccountHolderName: "",
    bankAccountNumber: "",
    bankIfsc: "",
    bankName: "",

    profilePictureUrl: "",
    introVideoUrl: "",
    sampleConsultationUrl: "",

    bio: "",
    websiteUrl: "",
    youtubeUrl: "",
    instagramUrl: "",
    termsAgreed: false,
    agreementAccepted: false,
    ...(savedDraft?.formData || {}),
    ...(hasVerifiedDbPhone && !savedDraft?.formData?.mobile ? { mobile: verifiedInitialDigits, otpVerified: true } : {}),
    ...(signedInName ? { fullName: signedInName } : {}),
    ...(signedInEmail ? { email: signedInEmail } : {}),
  }));

  useEffect(() => {
    if (hasVerifiedDbPhone) {
      setFormData(prev => prev.otpVerified ? prev : { ...prev, mobile: verifiedInitialDigits, otpVerified: true });
      setCurrentStep(s => (s === 1 ? 2 : s));
    }
  }, [hasVerifiedDbPhone, verifiedInitialDigits]);

  useEffect(() => {
    try {
      const hasProgress = currentStep > 1 || formData.otpVerified || !!formData.mobile;
      if (!hasProgress) {
        localStorage.removeItem(draftKey);
        return;
      }
      const { aadhaarNumber, panNumber, bankAccountNumber, otpCode, ...rest } = formData;
      const compactDraft = Object.fromEntries(
        Object.entries(rest).filter(([, v]) => v !== "" && v !== false && v !== null && v !== undefined)
      );
      localStorage.setItem(draftKey, JSON.stringify({ currentStep, formData: compactDraft }));
    } catch { }
  }, [currentStep, formData, draftKey]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [agreementOpen, setAgreementOpen] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  // The error box sits at the top of the form, but on long steps the button
  // that caused it is at the bottom: bring the message into view.
  useEffect(() => {
    if (errorMsg) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [errorMsg]);

  const updateForm = (fields: Partial<typeof formData>) => {
    setFormData(prev => ({ ...prev, ...fields }));
  };

  const handleProfileImageUpload = (file: File | null) => {
    if (!file) return;
    compressPhoto(file)
      .then((compressed) => {
        setErrorMsg("");
        updateForm({ profilePictureUrl: compressed });
      })
      .catch((e: Error) => setErrorMsg(e.message));
  };

  const toggleSelection = (key: "primaryExpertise" | "secondaryExpertise" | "languages" | "topics", value: string) => {
    const current = [...(formData[key] || [])];
    const index = current.indexOf(value);
    if (index !== -1) {
      current.splice(index, 1);
    } else {
      current.push(value);
    }
    updateForm({ [key]: current });
  };

  const handleSendOtp = async () => {
    const digits = String(formData.mobile || "").replace(/\D/g, "");
    if (digits.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    setErrorMsg("");
    setLoading(true);
    try {
      await api("/auth/phone/send", {
        method: "POST",
        body: JSON.stringify({ phone: digits, countryCode: formData.countryCode || "+91" }),
      });
      updateForm({ otpSent: true, otpVerified: false, otpCode: "" });
    } catch (e: any) {
      setErrorMsg(e?.message || "Could not send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const digits = String(formData.mobile || "").replace(/\D/g, "");
    if (digits.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    const code = String(formData.otpCode || "").trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg("Please enter the 6-digit OTP code sent to your mobile.");
      return;
    }
    setErrorMsg("");
    setLoading(true);
    try {
      await api("/auth/phone/verify", {
        method: "POST",
        body: JSON.stringify({ phone: digits, code, countryCode: formData.countryCode || "+91" }),
      });
      updateForm({ otpVerified: true });
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      setErrorMsg(e?.message || "Invalid or expired OTP code.");
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = () => {
    setErrorMsg("");

    // Step 1 Validation
    if (currentStep === 1) {
      const mobileDigits = String(formData.mobile || "").replace(/\D/g, "");
      if (mobileDigits.length !== 10) {
        setErrorMsg("Please enter a valid 10-digit mobile number.");
        return;
      }
      if (!formData.otpVerified) {
        setErrorMsg("Please verify your mobile number with OTP before continuing.");
        return;
      }
    }

    // Step 2 Validation
    if (currentStep === 2) {
      if (
        !formData.fullName.trim() ||
        !formData.displayName.trim() ||
        !formData.email.trim() ||
        !formData.gender.trim() ||
        !formData.dateOfBirth.trim() ||
        !formData.city.trim()
      ) {
        setErrorMsg("Please fill in all personal information fields.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        setErrorMsg("Please enter a valid email address.");
        return;
      }
    }

    // Step 3 Validation
    if (currentStep === 3) {
      if (!String(formData.yearsExperience).trim() || Number(formData.yearsExperience) < 1) {
        setErrorMsg("Please enter your years of active experience (minimum 1).");
        return;
      }
      if (FEATURE_PER_MINUTE && (!String(formData.pricePerMin).trim() || Number(formData.pricePerMin) < 5)) {
        setErrorMsg("Please enter your preferred consultation rate (minimum ₹5/min).");
        return;
      }
      if (!String(formData.consultationFee).trim() || Number(formData.consultationFee) < 100) {
        setErrorMsg("Please enter your slot booking rate (minimum ₹100/30 min).");
        return;
      }
      if (formData.primaryExpertise.length === 0) {
        setErrorMsg("Please select at least one method you practise.");
        return;
      }
      if (!formData.topics || formData.topics.length === 0) {
        setErrorMsg("Please select at least one topic you help with.");
        return;
      }
      if (formData.languages.length === 0) {
        setErrorMsg("Please select at least one language.");
        return;
      }
    }

    // Step 4 Validation (bio)
    if (currentStep === 4) {
      const bioLength = formData.backgroundDescription.trim().length;
      if (bioLength < BIO_MIN) {
        setErrorMsg(`Please write at least ${BIO_MIN} characters about yourself (${bioLength} so far). Customers read this before booking.`);
        return;
      }
      if (bioLength > BIO_MAX) {
        setErrorMsg(`Please keep your bio to ${BIO_MAX} characters (${bioLength} now).`);
        return;
      }
    }

    // Step 5 Validation (Profile Photo)
    if (currentStep === 5) {
      if (!formData.profilePictureUrl.trim()) {
        setErrorMsg("Please upload your profile photo before continuing.");
        return;
      }
    }

    if (currentStep < 6) {
      setCurrentStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      handleSubmitApplication();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmitApplication = async () => {
    const aadhaar = formData.aadhaarNumber.trim();
    const pan = formData.panNumber.trim().toUpperCase();
    const acctHolder = formData.bankAccountHolderName.trim();
    const acct = formData.bankAccountNumber.trim();
    const ifsc = formData.bankIfsc.trim().toUpperCase();

    const idCfg = GOVT_ID_CONFIG[formData.govtIdType];
    if (!formData.govtIdType || !aadhaar) {
      setErrorMsg(`Please enter your ${idCfg?.label || "Government ID number"}.`);
      return;
    }
    if (idCfg && !idCfg.pattern.test(aadhaar.toUpperCase())) {
      setErrorMsg(idCfg.error);
      return;
    }
    if (!pan || !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      setErrorMsg("Please enter a valid 10-character PAN number (e.g. ABCDE1234F).");
      return;
    }
    if (!acctHolder) {
      setErrorMsg("Please enter the bank account holder name.");
      return;
    }
    if (!acct || !/^\d{9,18}$/.test(acct)) {
      setErrorMsg("Please enter a valid bank account number (9 to 18 digits).");
      return;
    }
    if (!ifsc || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      setErrorMsg("Please enter a valid 11-character IFSC code (e.g. SBIN0001234).");
      return;
    }
    if (!formData.termsAgreed) {
      setErrorMsg("Please agree to the Ishavya Partner terms & declaration.");
      return;
    }
    if (!formData.agreementAccepted) {
      setErrorMsg("Please read and accept the Astrologer Partner Agreement.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    const payload = {
      id: astroId || `app-${Date.now()}`,
      user_id: astroId || `user-${Date.now()}`,
      full_name: formData.fullName,
      display_name: formData.displayName || formData.fullName,
      email: formData.email,
      mobile: formData.mobile,
      gender: formData.gender,
      date_of_birth: formData.dateOfBirth || null,
      city: formData.city,
      state: formData.state,
      years_experience: parseInt(formData.yearsExperience) || 5,
      primary_expertise: formData.primaryExpertise,
      secondary_expertise: formData.secondaryExpertise,
      languages: formData.languages,
      topics: formData.topics || [],
      partner_agreement_accepted: formData.agreementAccepted === true,
      price_per_min: parseFloat(formData.pricePerMin) || 20,
      consultation_fee: parseInt(formData.consultationFee) || 500,
      daily_availability_hours: parseInt(formData.dailyHours) || 4,
      highest_degree: formData.highestDegree,
      institution_name: formData.institutionName,
      year_of_passing: parseInt(formData.yearOfPassing) || 2018,
      learned_from: formData.learnedFrom,
      // One text, asked once: it is the bio on the profile and the background
      // the admin reviews.
      background_description: formData.backgroundDescription.trim(),
      govt_id_type: formData.govtIdType,
      aadhaar_number: formData.aadhaarNumber,
      pan_number: formData.panNumber,
      bank_account_holder_name: formData.bankAccountHolderName,
      bank_account_number: formData.bankAccountNumber,
      bank_ifsc: formData.bankIfsc,
      bank_name: formData.bankName,
      profile_picture_url: formData.profilePictureUrl,
      intro_video_url: formData.introVideoUrl,
      sample_consultation_url: formData.sampleConsultationUrl,
      bio: formData.backgroundDescription.trim(),
      website_url: formData.websiteUrl,
      youtube_url: formData.youtubeUrl,
      instagram_url: formData.instagramUrl,
      status: "SUBMITTED",
      is_live: false,
      created_at: new Date().toISOString()
    };

    // The server stores it against the signed-in astrologer. The browser can
    // no longer write this table: it holds Aadhaar, PAN and bank numbers, and
    // it used to be readable and writable by anyone.
    let saved: any;
    try {
      const res: any = await api("/admin/onboarding/applications", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      saved = res?.application;
      if (!saved) throw new Error("The server did not confirm your application.");
    } catch (e: any) {
      setLoading(false);
      setErrorMsg(e?.status === 401 || e?.status === 403
        ? "Your login has expired. Please sign in again and resubmit."
        : e?.message || "Could not submit your application. Please try again.");
      return;
    }

    // Cache the server's copy, which has the ID and bank numbers masked.
    try {
      localStorage.setItem(`Ishavya_astro_onboarding_app_${saved.id}`, JSON.stringify(saved));
      localStorage.setItem(`Ishavya_astro_onboarding_app_current`, JSON.stringify(saved));
      localStorage.removeItem(draftKey);
    } catch (e) { }

    setLoading(false);
    onComplete(saved);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-10 px-4 font-sans text-[#3C3024]">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Top Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFFDF9] border border-[#C8A044]/40 shadow-xs text-[11px] font-bold tracking-wider text-[#5B1F24] uppercase">
            <Sparkles className="w-3.5 h-3.5 text-[#C8A044]" />
            Partner Onboarding Wizard
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#4A151B] tracking-tight">
            Join Ishavya Astrology Network
          </h1>

          <p className="text-xs sm:text-sm text-amber-950/70 max-w-xl mx-auto font-medium">
            Provide your lineage, credentials, and verification details to partner with us
          </p>
        </div>

        {/* Horizontal Progress Stepper Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-md border border-[#5B1F24]/10 overflow-hidden">
          <div className="flex items-center justify-between overflow-x-auto gap-3 pb-2 scrollbar-none">
            {STEPS.map((step) => {
              const isPassed = step.id < currentStep;
              const isCurrent = step.id === currentStep;

              return (
                <div key={step.id} className="flex items-center gap-2 flex-shrink-0">
                  <div
                    onClick={() => {
                      if (step.id < currentStep) setCurrentStep(step.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all cursor-pointer ${isCurrent
                      ? "bg-[#5B1F24] text-white shadow-sm font-bold"
                      : isPassed
                        ? "bg-amber-100/80 text-[#5B1F24] font-semibold"
                        : "bg-[#FAF6F0] text-gray-400 font-medium"
                      }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold ${isCurrent
                        ? "bg-white text-[#5B1F24]"
                        : isPassed
                          ? "bg-[#5B1F24] text-white"
                          : "bg-gray-200 text-gray-500"
                        }`}
                    >
                      {isPassed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : step.id}
                    </div>
                    <span className="text-xs whitespace-nowrap">{step.label}</span>
                  </div>
                  {step.id < 5 && <div className="w-4 h-[2px] bg-amber-900/10 flex-shrink-0" />}
                </div>
              );
            })}
          </div>

          {/* Stepper Scrollbar Track Visual */}
          <div className="w-full bg-[#FAF6F0] h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-[#5B1F24] h-full transition-all duration-300 rounded-full"
              style={{ width: `${(currentStep / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Form Container */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-[#5B1F24]/10 space-y-6">
          {errorMsg && (
            <div ref={errorRef} role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: MOBILE VERIFICATION */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <Phone className="w-5 h-5 text-[#C8A044]" /> Step 1: Mobile Verification
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  We will send you a one-time verification code to your mobile number.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Country Code
                  </label>
                  <CurvedSelect
                    value={formData.countryCode}
                    onValueChange={(val) => updateForm({ countryCode: val })}
                    options={[
                      { value: "+91", label: "IN India (+91)" },
                      { value: "+1", label: "US / CA (+1)" },
                      { value: "+44", label: "UK (+44)" },
                      { value: "+971", label: "UAE (+971)" },
                      { value: "+977", label: "Nepal (+977)" },
                    ]}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter your 10-digit mobile number"
                    value={formData.mobile}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                      updateForm({ mobile: digits, otpSent: false, otpVerified: false, otpCode: "" });
                    }}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] focus:outline-none focus:border-[#5B1F24]"
                  />
                </div>
              </div>

              {!formData.otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="w-full py-3.5 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold text-xs rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? "Sending Code..." : "Send OTP Verification Code"}
                </button>
              ) : (
                <div className="p-4 bg-[#FAF6F0] rounded-2xl space-y-3 border border-[#5B1F24]/10">
                  <p className="text-xs text-amber-950 font-bold">
                    Enter the OTP sent via SMS to {formData.countryCode} {formData.mobile}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={formData.otpCode}
                      onChange={(e) => updateForm({ otpCode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                      disabled={formData.otpVerified}
                      className="flex-1 bg-white border border-amber-900/20 rounded-full px-4 py-2.5 text-xs font-mono font-bold text-center tracking-widest text-[#3C3024] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={loading || formData.otpVerified}
                      className="px-6 py-2.5 bg-[#5B1F24] text-white font-bold text-xs rounded-full shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      {formData.otpVerified ? "Verified ✓" : loading ? "Verifying..." : "Verify Code"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: BASIC INFO */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <User className="w-5 h-5 text-[#C8A044]" /> Step 2: Basic Personal Information
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  Enter your official name, email, location, and personal details as per Government ID.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Acharya Devrat Sharma"
                    value={formData.fullName}
                    readOnly={!!signedInName}
                    disabled={!!signedInName}
                    onChange={(e) => { if (!signedInName) updateForm({ fullName: e.target.value }); }}
                    className={`w-full border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold outline-none ${signedInName
                      ? "bg-[#FAF6F0] text-[#7A6A58] cursor-not-allowed"
                      : "bg-[#FFFDF9] text-[#3C3024] focus:border-[#5B1F24]"
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Display Name (On Platform) *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Acharya Devrat"
                    value={formData.displayName}
                    onChange={(e) => updateForm({ displayName: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. devrat.sharma@gmail.com"
                    value={formData.email}
                    readOnly={!!signedInEmail}
                    disabled={!!signedInEmail}
                    onChange={(e) => { if (!signedInEmail) updateForm({ email: e.target.value }); }}
                    className={`w-full border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold outline-none ${signedInEmail
                      ? "bg-[#FAF6F0] text-[#7A6A58] cursor-not-allowed"
                      : "bg-[#FFFDF9] text-[#3C3024] focus:border-[#5B1F24]"
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Gender *
                  </label>
                  <CurvedSelect
                    value={formData.gender}
                    onValueChange={(val) => updateForm({ gender: val })}
                    options={[
                      { value: "MALE", label: "Male" },
                      { value: "FEMALE", label: "Female" },
                      { value: "OTHER", label: "Other" },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => updateForm({ dateOfBirth: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Varanasi / New Delhi"
                    value={formData.city}
                    onChange={(e) => updateForm({ city: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: EXPERTISE & PRICING */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#C8A044]" /> Step 3: Professional Expertise & Pricing
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  Select your primary specializations, consultation languages, experience, and your fee for a 30-minute slot.
                </p>
              </div>

              <div className={`grid grid-cols-1 ${FEATURE_PER_MINUTE ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-4`}>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Years of Active Experience *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={formData.yearsExperience}
                    onChange={(e) => updateForm({ yearsExperience: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                {FEATURE_PER_MINUTE && <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Preferred Consultation Rate (₹ / min) *
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={formData.pricePerMin}
                    onChange={(e) => updateForm({ pricePerMin: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>}

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Slot Booking Rate (₹ / 30 min) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={100000}
                    value={formData.consultationFee}
                    onChange={(e) => updateForm({ consultationFee: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-2 tracking-wider">
                  Methods you practise * (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {EXPERTISE_OPTIONS.map((exp) => {
                    const isSelected = formData.primaryExpertise.includes(exp);
                    return (
                      <button
                        key={exp}
                        type="button"
                        onClick={() => toggleSelection("primaryExpertise", exp)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${isSelected
                          ? "bg-[#5B1F24] text-white shadow-xs"
                          : "bg-[#FAF6F0] text-amber-950/70 hover:bg-amber-100 border border-[#5B1F24]/10"
                          }`}
                      >
                        {isSelected ? "− " : "+ "} {exp}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-2 tracking-wider">
                  Topics you help with * (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {TOPIC_OPTIONS.map((topic) => {
                    const isSelected = (formData.topics || []).includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleSelection("topics", topic)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${isSelected
                          ? "bg-[#5B1F24] text-white shadow-xs"
                          : "bg-[#FAF6F0] text-amber-950/70 hover:bg-amber-100 border border-[#5B1F24]/10"
                          }`}
                      >
                        {isSelected ? "− " : "+ "} {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-2 tracking-wider">
                  Languages Spoken * (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const isSelected = formData.languages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleSelection("languages", lang)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${isSelected
                          ? "bg-[#C8A044] text-white shadow-xs"
                          : "bg-[#FAF6F0] text-amber-950/70 hover:bg-amber-100 border border-[#5B1F24]/10"
                          }`}
                      >
                        {isSelected ? "− " : "+ "} {lang}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: LINEAGE & QUALIFICATIONS */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#C8A044]" /> Step 4: Lineage & Qualifications
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  Tell us about your astrological lineage, Gurukul/Parampara learning, or formal degrees.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Highest Astrology Degree / Qualification
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Jyotish Acharya / Shastri / Master"
                    value={formData.highestDegree}
                    onChange={(e) => updateForm({ highestDegree: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Institution / Gurukul / Parampara Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Banaras Hindu University / Bharatiya Vidya Bhavan"
                    value={formData.institutionName}
                    onChange={(e) => updateForm({ institutionName: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                  Traditional Guru / Lineage Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. Learned Prashna Kundali directly under Acharya Vidyanand Shastri"
                  value={formData.learnedFrom}
                  onChange={(e) => updateForm({ learnedFrom: e.target.value })}
                  className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                />
              </div>

              <div>
                <label htmlFor="astroBio" className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                  About you (your public bio) *
                </label>
                <p className="text-[11px] text-amber-950/60 font-medium mb-2">
                  Customers read this on your profile before they book. Write it to them: how you learned, what you
                  focus on and how you work in a consultation. You can edit it later from your dashboard.
                </p>
                <textarea
                  id="astroBio"
                  rows={7}
                  maxLength={BIO_MAX}
                  placeholder="e.g. I learned Vedic astrology from my guru in Varanasi and have practised for 12 years. I focus on career and marriage questions, and in a consultation I first study your chart, then explain what it shows in simple words and suggest practical remedies."
                  value={formData.backgroundDescription}
                  onChange={(e) => updateForm({ backgroundDescription: e.target.value })}
                  className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-2xl p-4 text-sm leading-relaxed font-medium text-[#3C3024] outline-none focus:border-[#5B1F24]"
                />
                {(() => {
                  const n = formData.backgroundDescription.trim().length;
                  return (
                    <p className={`text-[11px] font-semibold mt-1 text-right ${n < BIO_MIN ? "text-amber-800" : "text-emerald-700"}`}>
                      {n < BIO_MIN ? `${n} / ${BIO_MIN} characters minimum` : `${n} / ${BIO_MAX} characters`}
                    </p>
                  );
                })()}
              </div>
            </div>
          )}

          {/* STEP 5: PROFILE PHOTO UPLOAD */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <Upload className="w-5 h-5 text-[#C8A044]" /> Step 5: Profile Photo Upload
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  Upload a clear portrait photo that will be displayed to seekers on your profile.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center gap-4 p-6 sm:p-8 rounded-3xl border-2 border-dashed border-amber-900/20 bg-[#FFFDF9] text-center">
                {formData.profilePictureUrl ? (
                  <div className="relative">
                    <img
                      src={formData.profilePictureUrl}
                      alt="Profile preview"
                      className="w-32 h-32 rounded-3xl object-cover border-2 border-[#C8A044] shadow-md"
                    />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-3xl bg-[#FAF6F0] border border-amber-900/15 flex items-center justify-center text-[#5B1F24]/50">
                    <User className="w-10 h-10" />
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#4A151B]">
                    Profile Photo *
                  </p>
                  <p className="text-[11px] text-amber-950/60">
                    JPG, PNG, or WebP. Automatically optimized for your consult profile.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5B1F24] hover:bg-[#7A2A30] text-white text-xs font-bold shadow-sm transition-all cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{formData.profilePictureUrl ? "Change Profile Photo" : "Upload Profile Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleProfileImageUpload(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 6: IDENTITY & BANKING */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold font-serif text-[#4A151B] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#C8A044]" /> Step 6: Identity Verification & Bank Details
                </h3>
                <p className="text-xs text-amber-950/60 font-medium mt-1">
                  Required for identity verification, regulatory compliance, and daily consultation payouts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Government ID Type *
                  </label>
                  <CurvedSelect
                    value={formData.govtIdType}
                    onValueChange={(val) => updateForm({ govtIdType: val, aadhaarNumber: "" })}
                    options={[
                      { value: "AADHAAR", label: "Aadhaar Card" },
                      { value: "PAN", label: "PAN Card" },
                      { value: "PASSPORT", label: "Passport" },
                      { value: "VOTER_ID", label: "Voter ID Card" },
                    ]}
                  />
                </div>

                {(() => {
                  const idCfg = GOVT_ID_CONFIG[formData.govtIdType] || GOVT_ID_CONFIG.AADHAAR;
                  return (
                    <div>
                      <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                        {idCfg.label} *
                      </label>
                      <input
                        type="text"
                        inputMode={idCfg.inputMode}
                        maxLength={idCfg.maxLength}
                        placeholder={idCfg.placeholder}
                        value={formData.aadhaarNumber}
                        onChange={(e) => {
                          const val = formData.govtIdType === "AADHAAR"
                            ? e.target.value.replace(/\D/g, "").slice(0, idCfg.maxLength)
                            : e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, idCfg.maxLength);
                          updateForm({ aadhaarNumber: val });
                        }}
                        className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                      />
                    </div>
                  );
                })()}

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    PAN Card Number *
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={formData.panNumber}
                    onChange={(e) => updateForm({ panNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold uppercase text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Bank Account Holder Name *
                  </label>
                  <input
                    type="text"
                    placeholder="As appearing on bank passbook"
                    value={formData.bankAccountHolderName}
                    onChange={(e) => updateForm({ bankAccountHolderName: e.target.value })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Bank Account Number *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="Enter Account Number"
                    value={formData.bankAccountNumber}
                    onChange={(e) => updateForm({ bankAccountNumber: e.target.value.replace(/\D/g, "").slice(0, 18) })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-amber-950/70 mb-1 tracking-wider">
                    Bank IFSC Code *
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. SBIN0001234"
                    value={formData.bankIfsc}
                    onChange={(e) => updateForm({ bankIfsc: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11) })}
                    className="w-full bg-[#FFFDF9] border border-amber-900/20 rounded-full px-5 py-3 text-xs font-semibold uppercase text-[#3C3024] outline-none focus:border-[#5B1F24]"
                  />
                </div>
              </div>

              <div className="p-4 bg-[#FAF6F0] rounded-2xl border border-[#5B1F24]/10 flex items-start gap-3 mt-6">
                <input
                  type="checkbox"
                  id="termsCheck"
                  checked={formData.termsAgreed}
                  onChange={(e) => updateForm({ termsAgreed: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded text-[#5B1F24] focus:ring-[#5B1F24]"
                />
                <label htmlFor="termsCheck" className="text-xs text-amber-950/80 font-medium leading-relaxed">
                  I hereby declare that all astrological qualifications, certificates, and details provided are authentic and true to my knowledge. I agree to abide by Ishavya Code of Ethics.
                </label>
              </div>

              <div className="p-4 bg-[#FAF6F0] rounded-2xl border border-[#5B1F24]/10 flex items-start gap-3">
                <input
                  type="checkbox"
                  id="agreementCheck"
                  checked={formData.agreementAccepted === true}
                  onChange={(e) => updateForm({ agreementAccepted: e.target.checked })}
                  className="mt-0.5 w-4 h-4 rounded text-[#5B1F24] focus:ring-[#5B1F24]"
                />
                <div className="text-xs text-amber-950/80 font-medium leading-relaxed">
                  <label htmlFor="agreementCheck">I have read and agree to the </label>
                  <button
                    type="button"
                    onClick={() => setAgreementOpen(true)}
                    className="font-bold text-[#5B1F24] underline cursor-pointer"
                  >
                    Astrologer Partner Agreement
                  </button>
                  <label htmlFor="agreementCheck">
                    : a 70% share of each consultation, 10% commission on products I recommend, weekly payouts, and keeping all consultations and payments on Ishavya.
                  </label>
                </div>
              </div>
              <PartnerAgreementDialog
                open={agreementOpen}
                onOpenChange={setAgreementOpen}
                onAgree={() => {
                  updateForm({ agreementAccepted: true });
                  setAgreementOpen(false);
                  setErrorMsg("");
                }}
              />
            </div>
          )}

          {/* Action Bar at Bottom */}
          <div className="pt-6 border-t border-[#5B1F24]/10 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                className="px-6 py-3 bg-[#FAF6F0] hover:bg-amber-100 text-[#5B1F24] font-bold text-xs rounded-full border border-[#5B1F24]/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" /> Previous Step
              </button>
            ) : <div />}

            <button
              type="button"
              onClick={handleNextStep}
              disabled={loading}
              className="px-8 py-3 bg-[#5B1F24] hover:bg-[#7A2A30] text-white font-bold text-xs rounded-full shadow-md transition-all cursor-pointer flex items-center gap-1.5 ml-auto"
            >
              <span>{currentStep === 6 ? (loading ? "Submitting Application..." : "Submit Application") : "Next Step"}</span>
              {currentStep < 6 && <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
