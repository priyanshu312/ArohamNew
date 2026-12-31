// Everything the home page shows, from real data.
import { useMemo, useState } from "react";
import { useProducts, groupVariants } from "@ishavya/shared-hooks/useProducts";
import { useLatestReviews } from "@ishavya/shared-hooks/useReviews";
import { useAstrologers, useMyBookings, useNow, nextBookingFor, DEFAULT_SLOT_FEE } from "@/features/consult";
import { useBlogPosts } from "@/features/blog";
import { CONCERNS, matchConcern } from "./concerns";
import { buildRails, featuredProducts, lowestPrice } from "./rails";
import { ALL, bySpecialty, specialtyChips } from "./astrologerChips";
import { shopScore, toReviewCards } from "./reviews";
import { buildReels } from "./reels";
import { SAMPLE_TESTIMONIALS } from "./testimonials";
import { FEATURE_ONLINE_STATUS, FEATURE_SAMPLE_TESTIMONIALS } from "@/config/features";

export function useHome() {
  const { products } = useProducts();
  const { astrologers } = useAstrologers();
  const { reviews } = useLatestReviews(8);
  const { posts } = useBlogPosts();
  const { bookings } = useMyBookings();
  const now = useNow(30_000);

  const listings = useMemo(() => groupVariants(products), [products]);
  const [concernId, setConcernId] = useState(CONCERNS[0].id);
  const [chip, setChip] = useState(ALL);

  const chips = useMemo(() => specialtyChips(astrologers), [astrologers]);
  return {
    hero: {
      astrologerFaces: astrologers.slice(0, 4).map(a => a.avatar),
      // 0 while online status is hidden (the hero then doesn't say "online now").
      onlineCount: FEATURE_ONLINE_STATUS ? astrologers.filter(a => a.status === "online").length : 0,
      lowestPrice: lowestPrice(listings),
      lowestSlotFee: astrologers.length ? Math.min(...astrologers.map(a => a.consultationFee || DEFAULT_SLOT_FEE)) : null,
    },
    concerns: CONCERNS,
    concernId,
    setConcernId,
    match: useMemo(() => matchConcern(concernId, { products: listings, astrologers }), [concernId, listings, astrologers]),
    chips,
    chip: chips.includes(chip) ? chip : ALL,
    setChip,
    astrologers: bySpecialty(astrologers, chips.includes(chip) ? chip : ALL),
    rails: useMemo(() => buildRails(listings), [listings]),
    featured: useMemo(() => featuredProducts(listings), [listings]),
    reviews: useMemo(() => (FEATURE_SAMPLE_TESTIMONIALS ? SAMPLE_TESTIMONIALS : toReviewCards(reviews)), [reviews]),
    score: useMemo(() => shopScore(products), [products]),
    reels: useMemo(() => buildReels(listings), [listings]),
    posts: posts.slice(0, 3),
    /** The customer's next booking with this astrologer (their card shows it). */
    bookingFor: (astrologerId: string) => nextBookingFor(bookings, astrologerId, now),
  };
}

export type HomeModel = ReturnType<typeof useHome>;
