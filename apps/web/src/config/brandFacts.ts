// Figures and people the site states about Ishavya. Every figure here was
// confirmed by the founders (10 Dec 2026); change them here, nowhere else.

export interface TrustFigure { n: string; sup?: string; label: [string, string] }

export const TRUST_FIGURES: TrustFigure[] = [
  { n: "100", sup: "%", label: ["Products", "energised"] },
  { n: "100", sup: "%", label: ["Gemstones with", "lab certificate"] },
  { n: "30", sup: "+", label: ["Years of our founder's", "experience"] },
  { n: "5", sup: "+", label: ["Indian languages", "spoken"] },
  { n: "200", sup: "+", label: ["Happy", "customers"] },
];

export interface Founder { name: string; role: string; photo?: string; profileUrl?: string }

/** The four co-founders, equal partners. Add `photo` and `profileUrl` when ready. */
export const FOUNDERS: Founder[] = [
  { name: "Vandana Singh", role: "Co-founder & Chief Executive Officer" },
  { name: "Manish Dhiman", role: "Co-founder & Chief Managing Officer" },
  { name: "Madan Mohan Singh", role: "Co-founder & Chief Mentor" },
  { name: "Priyanshu Agarwal", role: "Co-founder & Chief Technology Officer" },
];

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
