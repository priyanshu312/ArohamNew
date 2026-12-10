// PLACEHOLDER testimonials for the home page: the agency's sample people with
// stock photos (Unsplash). They are NOT real customers. Replace them with real
// customers' words and photos (with consent) before launch, or turn
// FEATURE_SAMPLE_TESTIMONIALS off to show real reviews instead.
// Tracked in docs/ui-migration/later.md.
import type { ReviewCard } from "./reviews";

const face = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=120&h=120&q=75&crop=faces`;

export const SAMPLE_TESTIMONIALS: ReviewCard[] = [
  {
    id: "t1", stars: 5,
    text: "I was sceptical. The astrologer didn't sell me fear. He explained my Saturn period calmly, suggested one simple remedy, and the mala arrived in three days with its certificate.",
    product: "Consultation + 5 Mukhi Rudraksha", productHref: "/shop?category=Rudraksha",
    name: "Rohit Deshmukh", role: "Software engineer", city: "Pune", verified: true, photo: face("1757744705465-ea08b0ddc38a"),
  },
  {
    id: "t2", stars: 5,
    text: "I once bought a “sapphire” online that turned out to be glass. Here I saw the lab report before I paid, and the stone matched it exactly.",
    product: "Blue Sapphire · Neelam", productHref: "/shop?category=Gemstone",
    name: "Rajesh Malhotra", role: "Textile business owner", city: "Ludhiana", verified: true, photo: face("1779281128550-8cc634361a17"),
  },
  {
    id: "t3", stars: 5,
    text: "Bought a Shree Yantra for my mother's puja room. It came well packed within a week, with a clear note on how to place it.",
    product: "Shree Yantra", productHref: "/shop?category=Yantra",
    name: "Subrata Ghosh", role: "School teacher", city: "Kolkata", verified: true, photo: face("1774437678715-fb40846dc252"),
  },
  {
    id: "t4", stars: 5,
    text: "Living abroad, I can't just visit a temple. The energising video of my rudraksha, with my own name in the sankalp, made it feel personal.",
    product: "5 Mukhi Rudraksha", productHref: "/shop?category=Rudraksha",
    name: "Arjun Nair", role: "Product manager", city: "London", verified: true, photo: face("1741363863033-2d68f0bd9fde"),
  },
];
