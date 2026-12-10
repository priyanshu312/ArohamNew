// The image-led "more about this product" sections under the buy box (the
// agency's A+ content). Chosen by category; the photos are the agency's.
import type { IshavyaProduct } from "@ishavya/shared-types";

const U = (id: string, w: number, h: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;
const IMG = {
  gem1: "1605821771565-35e0d046a2fb", gem2: "1705575472028-d92d0bba6608", gem3: "1678245687839-231ed039a18b", ring: "1592317295760-5c1f677dfc78",
  rud1: "1678920005141-8832ef4a090a", rud2: "1650809652935-2e5002ba40bf", petals: "1705575480602-8bbd28173fdc", mala: "1685419367862-1dd40253bf2b",
  yantra: "1782486072366-34564a7030be", aarti: "1716573260891-23ad993e8833", kashi: "1661771402987-9dc9db2cbb63",
  thali: "1761295908075-065ac2db0f5c", clay: "1675507313033-3ac8ae16ef37", brass: "1783255571174-d329a3895407", shiv: "1712777021832-d6ba7a865093",
};

export interface APlusTile { img: string; title: string; text: string }
export interface APlus {
  banner: { img: string; title: string; accent: string; text: string };
  tiles: APlusTile[];
  proof: string;
  certified: boolean;
}

type Kind = "gemstones" | "rudraksha" | "malas" | "yantras" | "home";
const tile = (id: string, title: string, text: string): APlusTile => ({ img: U(id, 700, 520), title, text });

const CONTENT: Record<Kind, Omit<APlus, "certified">> = {
  gemstones: {
    banner: { img: U(IMG.gem2, 1600, 640), title: "Natural, untreated, ", accent: "and proven.", text: "Every stone is mined, cut and tested before it is ever offered to you. If it were treated, the lab report would say so." },
    tiles: [
      tile(IMG.gem1, "Natural and untreated", "No heating, glass filling or dye. Colour and clarity are the stone’s own."),
      tile(IMG.gem3, "Lab report with every stone", "An independent lab confirms weight, origin and treatment. Check the number online."),
      tile(IMG.ring, "Set by hand, open back", "Rings are made so the stone touches your skin, the way the shastras prescribe."),
    ],
    proof: "Lab-certified (IGI / GIA)",
  },
  rudraksha: {
    banner: { img: U(IMG.rud1, 1600, 640), title: "Real beads, ", accent: "seen from the inside.", text: "Sourced directly from growers in Nepal and checked under X-ray, so the mukhis you count are the mukhis inside." },
    tiles: [
      tile(IMG.rud2, "Natural mukhis", "Lines run top to bottom, uneven and deep. Never carved, never glued."),
      tile(IMG.petals, "X-ray tested", "Each bead’s inner seed compartments are checked against its outer mukhis."),
      tile(IMG.shiv, "Energised at Kashi", "Abhishek and pran pratishtha by our pandits, with your name in the sankalp."),
    ],
    proof: "X-ray report",
  },
  malas: {
    banner: { img: U(IMG.mala, 1600, 640), title: "Strung for ", accent: "daily japa.", text: "Hand-knotted between every bead so the mala sits right in your hand and lasts for years of practice." },
    tiles: [
      tile(IMG.mala, "Knotted by hand", "A knot between each bead stops wear and keeps your count steady."),
      tile(IMG.petals, "Natural beads only", "Rudraksha, sphatik and gemstone beads, never plastic or glass."),
      tile(IMG.aarti, "Energised for you", "Blessed in your name before it leaves us, with a video of the ritual."),
    ],
    proof: "Quality-checked bead by bead",
  },
  yantras: {
    banner: { img: U(IMG.yantra, 1600, 640), title: "Sacred geometry, ", accent: "made with care.", text: "Each yantra follows the exact proportions of the texts, and is checked by our pandits before it is energised." },
    tiles: [
      tile(IMG.yantra, "Made to the texts", "Every line and proportion follows the shastra, on metal, bhojpatra or framed."),
      tile(IMG.kashi, "Correct geometry", "Every triangle and petal checked against the shastra before energising."),
      tile(IMG.aarti, "Pran pratishtha included", "Energised by our pandits with your name, ready to place in your home."),
    ],
    proof: "Checked by our pandits",
  },
  home: {
    banner: { img: U(IMG.thali, 1600, 640), title: "Made for ", accent: "your home and puja.", text: "Honest, well-made pieces from artisan families we have worked with for years." },
    tiles: [
      tile(IMG.brass, "Real materials", "Solid brass, stone and natural materials that age beautifully. No coated alloys."),
      tile(IMG.clay, "Handmade by artisans", "Cast, carved and polished by hand in small batches."),
      tile(IMG.aarti, "Energised before it ships", "Pran pratishtha by our pandits, so it is ready to place the day it arrives."),
    ],
    proof: "Quality-checked before packing",
  },
};

const KIND: Record<string, Kind> = {
  gemstone: "gemstones", ring: "gemstones", pendant: "gemstones",
  rudraksha: "rudraksha", bracelet: "rudraksha",
  mala: "malas",
  yantra: "yantras",
};

// Rings and pendants are gemstone pieces only when they hold a stone; a plain
// metal locket isn't lab-tested.
const HAS_STONE = /gem|stone|pearl|ruby|emerald|sapphire|neelam|pukhraj|navratna|jasper|hessonite|gomed|coral|moonga|opal|topaz|garnet|cat'?s eye|amethyst|citrine|onyx/i;

export function aplusFor(p: IshavyaProduct): APlus {
  const cat = (p.category || "").trim().toLowerCase().replace(/s$/, "");
  const jewellery = cat === "ring" || cat === "pendant";
  const kind = jewellery && !HAS_STONE.test(`${p.name} ${p.subtitle || ""}`) ? "home" : KIND[cat] ?? "home";
  return { ...CONTENT[kind], certified: kind === "gemstones" || kind === "rudraksha" };
}

/** Whether the product page may say "Lab-certified" for this product. */
export const isCertified = (p: IshavyaProduct) => aplusFor(p).certified;

export const JOURNEY = [
  ["Sourced", "Directly from growers, miners and artisan families we know."],
  ["Tested", "Lab or X-ray checked, then inspected by our team."],
  ["Chart-checked", "An astrologer confirms it suits the birth details you share."],
  ["Energised", "Pran pratishtha in your name, recorded on video."],
  ["Delivered", "Sealed, insured and tracked to your door."],
] as const;

export function comparisonRows(a: APlus): [string, true | false | string, true | false | string][] {
  return [
    [a.proof, true, a.certified ? "Rarely" : "Sometimes"],
    ["Energised in your name, with video", true, false],
    ["Free chart check before dispatch", true, false],
    ["Tamper-proof, insured packing", true, "Sometimes"],
    ["Damaged item replaced", true, "Sometimes"],
    ["Astrologer support after you buy", true, false],
  ];
}

export function inTheBox(p: IshavyaProduct, a: APlus): [string, string][] {
  const isRudraksha = /rudraksha|bracelet/i.test(p.category || "");
  return [
    [p.name, p.subtitle || ""],
    a.certified ? [isRudraksha ? "X-ray report" : "Lab certificate", "Original, with its number"] : ["Care card", "How to clean and store it"],
    ["Wearing or placement guide", "Day, time and mantra"],
    ["Energising video", "Sent on WhatsApp"],
  ];
}
