// What astrologers on Ishavya offer. Used by the partner sign-up wizard and the
// astrologer dashboard's profile settings, so both always show the same lists.
// Astrology only, to fit the brand. Change the lists here, nowhere else.

/** Methods an astrologer practises (stored in astrologers.specialties). */
export const ASTROLOGY_METHODS = [
  "Vedic Kundali",
  "Kundli Matching (Gun Milan)",
  "KP Astrology",
  "Prashna Shastra",
  "Nadi Jyotish",
  "Jaimini Astrology",
  "Varshphal",
  "Lal Kitab",
  "Western Astrology",
  "Medical Astrology",
  "Numerology",
  "Name Numerology",
  "Loshu Grid",
  "Tarot Reading",
  "Palmistry",
  "Face Reading",
  "Vastu Shastra",
  "Gemology",
  "Muhurat & Puja",
  "Past Life Regression",
] as const;

/** Life areas an astrologer helps with (stored in astrologers.topics). */
export const CONSULTATION_TOPICS = [
  "Marriage",
  "Love & Relationships",
  "Career & Job",
  "Business & Finance",
  "Health",
  "Education",
  "Child & Family",
  "Foreign Travel & Settlement",
  "Legal Matters",
] as const;

/** Languages an astrologer can consult in. */
export const CONSULTATION_LANGUAGES = [
  "Hindi", "English", "Sanskrit", "Gujarati", "Marathi",
  "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi",
] as const;

/** Version of the Astrologer Partner Agreement shown at /astrologer-terms. */
export const PARTNER_AGREEMENT_VERSION = "2026-12";
