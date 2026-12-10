// Search state for the header's search overlay.
import { useMemo, useState } from "react";
import { useProducts, groupVariants } from "@ishavya/shared-hooks/useProducts";
import { useAstrologers } from "@/features/consult";
import { useBlogPosts } from "@/features/blog";
import { searchSite, isEmpty, POPULAR_SEARCHES } from "./searchSite";

export function useSiteSearch() {
  const [query, setQuery] = useState("");
  const { products } = useProducts();
  const { astrologers } = useAstrologers();
  const { posts } = useBlogPosts();
  // One card per listing, as in the shop: "baglamukhi" shows the yantra once.
  const listings = useMemo(() => groupVariants(products), [products]);
  const results = useMemo(
    () => searchSite(query, { products: listings, astrologers, posts }),
    [query, listings, astrologers, posts],
  );
  return {
    query,
    setQuery,
    results,
    nothingFound: !!results && isEmpty(results),
    suggestions: POPULAR_SEARCHES,
  };
}
