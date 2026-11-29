import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, Sparkles } from "lucide-react";
import { MAROON, SAFFRON, GOLD, IVORY, SANS, SERIF } from "@nakshra/shared-config/theme";
import { PURPOSES } from "@nakshra/shared-config/data";

import { IshavyaProduct } from "@nakshra/shared-types/product";
import { ProductCard } from "@visual/components/product/ProductCard";
import { useTranslation } from "react-i18next";

export function ProductsAndCombos({ products, onProductClick, onAddCombo: _onAddCombo, onAddToCart }: {
  products: IshavyaProduct[];
  onProductClick: (p: IshavyaProduct) => void;
  onAddCombo: (name: string) => void;
  onAddToCart: (p: IshavyaProduct) => void;
}) {
  const navigate = useNavigate();
  const [wish, setWish] = useState<Record<string, boolean>>({});
  const [activePurpose, setActivePurpose] = useState<string>(PURPOSES[0]);
  const { t } = useTranslation();

  const toggleWish = (key: string, e: React.MouseEvent) => { e.stopPropagation(); setWish(w => ({ ...w, [key]: !w[key] })); };

  if (!products || products.length === 0) return null;

  const dbPurposes = Array.from(
    new Set(products.map(p => (p.purpose || "").trim()).filter(Boolean))
  );
  const availablePurposes = [
    ...PURPOSES.filter(prp => dbPurposes.some(dp => dp.toLowerCase() === prp.toLowerCase())),
    ...dbPurposes.filter(dp => !PURPOSES.some(prp => prp.toLowerCase() === dp.toLowerCase())),
  ];
  const selectedPurpose = availablePurposes.find(p => p.toLowerCase() === activePurpose.toLowerCase()) || availablePurposes[0] || "";
  const purposeProducts = selectedPurpose
    ? products
        .filter(p => (p.purpose || "").trim().toLowerCase() === selectedPurpose.toLowerCase())
        .sort((a, b) => b.id - a.id)
    : [];

  // A shelf shows its first six. The nine bhojpatra yantras sit together in
  // the shop's order, so they filled half the Yantras row and hid the other
  // yantras. Each keeps its own card; they just follow the rest of the shelf.
  const isBhojpatra = (p: IshavyaProduct) => /bhojpatra/i.test(p.variantGroup || p.name);
  const yantras = products.filter(p => p.category === "Yantra");
  const yantraShelf = [...yantras.filter(p => !isBhojpatra(p)), ...yantras.filter(isBhojpatra)];

  // "Our Picks" is one of each kind the category shelves below don't cover,
  // Rudraksha first. Rudraksha had a shelf of its own, but its fourteen mukhi
  // are options of one listing, so that shelf held a single card. The title
  // claims nothing it can't back up: there is no sales data behind a
  // "Trending" or "Bestselling" label.
  const shelvedCategories = ["Yantra", "Pendant", "Vastu"];
  const picks = products.filter((p, i) =>
    !shelvedCategories.includes(p.category || "") && products.findIndex(q => q.category === p.category) === i);

  // Category shelves of what the shop actually sells, each filtered by its own
  // category so "View all" lands somewhere real. What was here before was five
  // shelves of the same products under invented labels — "Bestselling", "Fav
  // Items", "Mega Sale" — whose View all links opened an empty shop page.
  // "Our Picks" spans categories, so its View all opens the whole shop.
  const shelves: [string, string, string, IshavyaProduct[], string][] = [
    ["Yantras", t("products.shelf_yantra", "Sacred geometry"), "Yantra",
      yantraShelf, MAROON],
    ["Our Picks", t("products.shelf_picks", "Rudraksha, mala and more"), "",
      picks, SAFFRON],
    ["Pendants", t("products.shelf_pendant", "Set in silver and gold"), "Pendant",
      products.filter(p => p.category === "Pendant"), GOLD],
    ["Vastu", t("products.shelf_vastu", "For the home and the office"), "Vastu",
      products.filter(p => p.category === "Vastu"), "#4A8A4A"],
  ].filter(sh => (sh[3] as IshavyaProduct[]).length > 0) as [string, string, string, IshavyaProduct[], string][];


  return (
    <section className="py-10 lg:py-20 px-4 sm:px-6 lg:px-10" style={{ background: "#FAF7F2" }}>
      <div className="max-w-7xl mx-auto space-y-8 lg:space-y-12">
        {/* Purpose & Benefit Interactive Shelf */}
        {availablePurposes.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5 lg:mb-7">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <Sparkles size={13} style={{ color: GOLD }} />
                  <span className="text-xs tracking-[0.18em] uppercase font-medium" style={{ color: GOLD, fontFamily: SANS }}>
                    {t("products.purpose_eyebrow", "Purpose & Benefit")}
                  </span>
                </div>
                <h2 style={{ fontFamily: SERIF, fontSize: "clamp(1.6rem,3.5vw,2.5rem)", fontWeight: 500, color: MAROON, lineHeight: 1.15 }}>
                  {t("products.purpose_title", "Shop by Intention")}
                </h2>
              </div>
              <button
                onClick={() => navigate(`/shop?purpose=${encodeURIComponent(selectedPurpose)}`)}
                className="flex items-center gap-1 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-60 self-start sm:self-auto"
                style={{ color: MAROON }}
              >
                {t("common.view_all", "View all")} ({purposeProducts.length}) <ChevronRight size={14} />
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-3 mb-5 lg:mb-7 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              {availablePurposes.map((prp) => {
                const count = products.filter(p => (p.purpose || "").trim().toLowerCase() === prp.toLowerCase()).length;
                const isActive = prp.toLowerCase() === selectedPurpose.toLowerCase();
                return (
                  <button
                    key={prp}
                    onClick={() => setActivePurpose(prp)}
                    className="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer"
                    style={{
                      background: isActive ? MAROON : "rgba(255,255,255,0.85)",
                      color: isActive ? IVORY : MAROON,
                      borderColor: isActive ? MAROON : "rgba(91,31,36,0.15)",
                      boxShadow: isActive ? "0 4px 14px rgba(91,31,36,0.18)" : "none",
                      fontFamily: SANS,
                    }}
                  >
                    <span>{prp}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-full font-bold"
                      style={{
                        background: isActive ? "rgba(255,255,255,0.2)" : "rgba(91,31,36,0.08)",
                        color: isActive ? IVORY : "#7A6A58",
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-6 gap-4">
              {purposeProducts.slice(0, 6).map((p, pi) => (
                <ProductCard
                  key={`prp-${selectedPurpose}-${pi}`}
                  product={p}
                  wishKey={`prp-${p.id}`}
                  wished={!!wish[`prp-${p.id}`]}
                  onToggleWish={toggleWish}
                  onProductClick={onProductClick}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
            <div className="flex md:hidden gap-3 overflow-x-auto pb-2 -mx-6 px-6 items-stretch" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              {purposeProducts.slice(0, 6).map((p, pi) => (
                <div key={`prp-m-${selectedPurpose}-${pi}`} className="flex flex-col h-full" style={{ minWidth: "68vw", maxWidth: "68vw", flexShrink: 0 }}>
                  <ProductCard
                    product={p}
                    wishKey={`prp-m-${p.id}`}
                    wished={!!wish[`prp-m-${p.id}`]}
                    onToggleWish={toggleWish}
                    onProductClick={onProductClick}
                    onAddToCart={onAddToCart}
                  />
                </div>
              ))}
            </div>

            <div className="h-px mt-8 lg:mt-12" style={{ background: "linear-gradient(90deg,transparent,rgba(91,31,36,0.1),transparent)" }} />
          </div>
        )}

        {shelves.map(([title, eyebrow, category, products, eyebrowColor], si) => (
          <div key={title}>
            {si > 0 && <div className="h-px mb-6 lg:mb-10" style={{ background: "linear-gradient(90deg,transparent,rgba(91,31,36,0.1),transparent)" }} />}
            <div className="flex items-end justify-between gap-4 mb-4 lg:mb-8">
              <div>
                <div className="mb-1.5">
                  <span className="text-xs tracking-[0.18em] uppercase font-medium" style={{ color: eyebrowColor, fontFamily: SANS }}>{eyebrow}</span>
                </div>
                <h2 style={{ fontFamily: SERIF, fontSize: "clamp(1.6rem,3.5vw,2.5rem)", fontWeight: 500, color: MAROON, lineHeight: 1.15 }}>{title}</h2>
              </div>
              <button onClick={() => navigate(category ? `/shop?category=${encodeURIComponent(category as string)}` : "/shop")} className="flex items-center gap-1 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-60" style={{ color: MAROON }}>
                {t("common.view_all", "View all")} <ChevronRight size={14} />
              </button>
            </div>

            <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-6 gap-4">
              {products.slice(0, 6).map((p, pi) => (
                <ProductCard key={`${si}-${pi}`} product={p} wishKey={`${si}-${p.id}`}
                  wished={!!wish[`${si}-${p.id}`]} onToggleWish={toggleWish}
                  onProductClick={onProductClick} onAddToCart={onAddToCart} />
              ))}
            </div>
            <div className="flex md:hidden gap-3 overflow-x-auto pb-2 -mx-6 px-6 items-stretch" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              {products.slice(0, 6).map((p, pi) => (
                <div key={`${si}-${pi}-m`} className="flex flex-col h-full" style={{ minWidth: "68vw", maxWidth: "68vw", flexShrink: 0 }}>
                  <ProductCard product={p} wishKey={`${si}-m-${p.id}`}
                    wished={!!wish[`${si}-m-${p.id}`]} onToggleWish={toggleWish}
                    onProductClick={onProductClick} onAddToCart={onAddToCart} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
