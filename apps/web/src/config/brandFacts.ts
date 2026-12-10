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

const stock = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=200&h=200&q=75&crop=faces`;

/** The four co-founders, equal partners. PLACEHOLDER photos: stock images
 *  (Unsplash), not the founders. Replace with real photos and add each
 *  `profileUrl` before launch (docs/ui-migration/later.md). */
export const FOUNDERS: Founder[] = [
  { name: "Vandana Singh", role: "Co-founder & Chief Executive Officer", photo: stock("1759840278381-bf7d5e332050") },
  { name: "Manish Dhiman", role: "Co-founder & Chief Managing Officer", photo: stock("1774437678561-c321687f6986") },
  { name: "Madan Mohan Singh", role: "Co-founder & Chief Mentor", photo: stock("1779630986800-f0ed643f357b") },
  { name: "Priyanshu Agarwal", role: "Co-founder & Chief Technology Officer", photo: stock("1742981365880-698cfb84492d") },
];

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
