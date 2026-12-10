// Everything the shop listing does, apart from how it looks: the filters and
// their URL, the product list they produce, and the shelf/tile layout rules.
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useProducts, groupVariants } from "@ishavya/shared-hooks/useProducts";
import {
  FAMILIES, MAX_PRICE, SHELVES, type ListedProduct, type Shelf, type ShopFilters,
  categoryOptions, collapseFamilies, displayTitleFor, filterAndSort, filtersFromParams,
  filtersToParams, isShelf, purposeOptions,
} from "./shopFilters";

const scrollToTop = () => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

export function useShop() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const titleParam = searchParams.get("title") || searchParams.get("collection") || "";
  const catParam = searchParams.get("category") || "";
  const purposeParam = searchParams.get("purpose") || "";
  const familyParam = searchParams.get("family") || "";
  const family = FAMILIES.find(f => f.key === familyParam);

  const [initial] = useState(() => filtersFromParams(searchParams));
  const [cats, setCats] = useState<string[]>(initial.cats);
  const [prps, setPrps] = useState<string[]>(initial.prps);
  const [cols, setCols] = useState<string[]>(initial.cols);
  const [maxPrice, setMaxPrice] = useState<number>(initial.maxPrice);
  const [sort, setSort] = useState<string>(initial.sort);
  const filters: ShopFilters = { cats, prps, cols, maxPrice, sort };

  // A link to another category or collection (header menu, home tiles)
  // replaces the current choice.
  useEffect(() => { if (catParam) setCats([catParam]); }, [catParam]);
  useEffect(() => { if (titleParam) setCols([titleParam]); }, [titleParam]);
  useEffect(() => { if (purposeParam) setPrps([purposeParam]); }, [purposeParam]);

  // Keep the URL in step, so opening a product and pressing Back restores
  // the exact filters.
  useEffect(() => {
    const next = filtersToParams({ cats, prps, cols, maxPrice, sort }, familyParam);
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
  }, [cats, prps, cols, maxPrice, sort, familyParam, searchParams, setSearchParams]);

  const { products, loading } = useProducts();
  // One card per variant group; its options are picked on the product page.
  // Families collapse to one card too, except inside the family's own view.
  const grouped = groupVariants(products);
  const listed: ListedProduct[] = family ? grouped.filter(family.match) : collapseFamilies(grouped);
  const filtered = filterAndSort(listed, filters);

  const activeShelf = SHELVES.find(s => isShelf(cats, s));
  const displayTitle = displayTitleFor(filters, titleParam, family);
  const hasActiveFilters =
    cats.length > 0 || prps.length > 0 || (cols.length > 0 && cols[0] !== titleParam) || maxPrice < MAX_PRICE;

  const clearAll = () => { setCats([]); setPrps([]); setCols([]); setMaxPrice(MAX_PRICE); };

  return {
    // Data
    products,
    isLoading: loading,
    listed,
    filtered,
    family,
    // Filters
    cats, prps, cols, maxPrice, sort, titleParam,
    setMaxPrice,
    setSort,
    toggleCat: (c: string) => setCats(prev => (prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])),
    togglePrp: (p: string) => setPrps(prev => (prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])),
    // Collections are single-choice: picking the active one clears it.
    toggleCol: (c: string) => setCols(prev => (prev[0] === c ? [] : [c])),
    clearAll,
    hasActiveFilters,
    allCategories: categoryOptions(listed),
    allPurposes: purposeOptions(listed),
    // Heading and layout
    displayTitle,
    isCustom: displayTitle !== "Sacred Products",
    activeShelf,
    // The plain shop, as it opens, is shelves. Anything that narrows or
    // reorders the list shows one grid instead, since a shelf only holds its
    // best few. (The page also needs grid view for shelves.)
    canShowShelves: !hasActiveFilters && cols.length === 0 && !family && sort === "featured",
    showTiles: cols.length === 0 && !family && prps.length === 0 && maxPrice >= MAX_PRICE && (cats.length === 0 || !!activeShelf),
    // Navigation
    openShelf: (shelf: Shelf) => {
      setCats(activeShelf === shelf ? [] : shelf.cats);
      scrollToTop();
    },
    openProduct: (p: ListedProduct) => {
      if (p.familyKey) {
        navigate(`/shop?family=${p.familyKey}`);
        scrollToTop();
      } else {
        navigate(`/shop/${p.slug}`);
      }
    },
    leaveToShop: () => {
      clearAll();
      navigate("/shop");
    },
  };
}

export type ShopModel = ReturnType<typeof useShop>;
