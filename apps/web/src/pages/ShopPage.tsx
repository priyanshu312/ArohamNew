// The shop listing in the agency layout: category tiles, a filter sidebar
// (a drawer on phones), sort, removable filter pills and the product grid.
// On phones (agency v2) a sticky bar holds search, Filter and the category
// chips, and "Sort by" moves into the filter drawer.
// Every filter, the URL and the list itself come from useShop.
import { Fragment, useCallback, useState } from "react";
import { Link } from "react-router";
import "@/styles/agency/pages/shop.css";
import { PhoneFilterBar } from "@/components/site/PhoneFilterBar";
import { useDrawerLock } from "@/components/site/useDrawerLock";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { useShop, PRICE_BANDS, SHELVES } from "@/features/catalog";
import { useSeo, STATIC_PAGES } from "@/seo";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Highest rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
];

/** The "ask an astrologer" card sits after this many products. */
const HELP_AFTER = 6;

export function ShopPage() {
  const shop = useShop();
  const {
    isLoading, listed, filtered, family, cats, prps, cols, price, q, sort,
    setPrice, setQ, setSort, togglePrp, toggleCol, toggleCat, clearAll, hasActiveFilters,
    looseCats, allPurposes, shelfCount, displayTitle, isCustom, activeShelf, openShelf,
  } = shop;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useDrawerLock(drawerOpen, closeDrawer);

  useSeo(isCustom
    ? { ...STATIC_PAGES["/shop"], title: `${displayTitle} — Sacred Shop | Ishavya` }
    : STATIC_PAGES["/shop"]);

  const band = PRICE_BANDS.find(b => b.key === price);
  const pills: { key: string; label: string; remove: () => void }[] = [
    ...looseCats.map(c => ({ key: `cat:${c}`, label: c, remove: () => toggleCat(c) })),
    ...prps.map(p => ({ key: `for:${p}`, label: p, remove: () => togglePrp(p) })),
    ...cols.map(c => ({ key: `col:${c}`, label: c, remove: () => toggleCol(c) })),
    ...(price !== "any" && band ? [{ key: "price", label: band.label, remove: () => setPrice("any") }] : []),
    ...(q ? [{ key: "q", label: `“${q}”`, remove: () => setQ("") }] : []),
  ];
  const where = activeShelf ? ` in ${activeShelf.title}` : family ? ` in ${family.title}` : "";

  return (
    <div className="ish pg-shop">
        <section className="page-hero">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              {isCustom ? <><Link to="/shop" onClick={clearAll}>Sacred Shop</Link><span>{displayTitle}</span></> : <span>Sacred Shop</span>}
            </nav>
            <div className="ph-row">
              <div>
                {isCustom ? <h1>{displayTitle}</h1> : <h1>Sourced with care, <em>sent with intention</em>.</h1>}
                <p className="lede">
                  {family?.blurb ?? "Every gemstone comes with a lab report, every rudraksha is X-ray checked, and anything you choose can be energised in your name before it ships."}
                </p>
              </div>
              <label className="search-box" style={{ maxWidth: 380 }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input type="search" placeholder="Search the shop" aria-label="Search the shop" value={q} onChange={e => setQ(e.target.value)} />
              </label>
            </div>
          </div>
        </section>

        <div className="wrap">
          {!family && (
            <div className="cat-tiles five">
              {SHELVES.map(shelf => (
                <button key={shelf.title} type="button" className={activeShelf === shelf ? "cat-tile active" : "cat-tile"}
                  aria-pressed={activeShelf === shelf} onClick={() => openShelf(shelf)}>
                  <img src={shelf.img} alt="" loading="lazy" />
                  <b>{shelf.title}<small>{shelfCount(shelf)} products</small></b>
                </button>
              ))}
            </div>
          )}

          <PhoneFilterBar
            q={q} setQ={setQ} placeholder="Search the shop"
            filtersActive={pills.length > 0 || sort !== "featured"} onOpenFilters={() => setDrawerOpen(true)}
            chipsId="mcats" chipsLabel="Categories"
            chips={family ? undefined : <>
              <button type="button" className={cats.length === 0 ? "chip active" : "chip"} onClick={() => openShelf(null)}>All</button>
              {SHELVES.map(shelf => (
                <button key={shelf.title} type="button" className={activeShelf === shelf ? "chip active" : "chip"} onClick={() => openShelf(shelf)}>{shelf.title}</button>
              ))}
            </>}
          />

          <div className="listing has-msort">
            <aside className={drawerOpen ? "sidebar open" : "sidebar"} aria-label="Filters">
              <div className="sb-head"><b>Filters</b><button type="button" onClick={clearAll}>Clear all</button></div>
              <div className="fgroup m-sort">
                <h6>Sort by</h6>
                {SORTS.map(s => (
                  <label key={s.value} className="ck">
                    <input type="radio" name="msort" checked={sort === s.value} onChange={() => setSort(s.value)} />{s.label}
                  </label>
                ))}
              </div>
              {!family && (
                <div className="fgroup">
                  <h6>Category</h6>
                  <label className="ck">
                    <input type="radio" name="shelf" checked={cats.length === 0} onChange={() => openShelf(null)} />All products<small>{listed.length}</small>
                  </label>
                  {SHELVES.map(shelf => (
                    <label key={shelf.title} className="ck">
                      <input type="radio" name="shelf" checked={activeShelf === shelf} onChange={() => openShelf(shelf)} />
                      {shelf.title}<small>{shelfCount(shelf)}</small>
                    </label>
                  ))}
                </div>
              )}
              {allPurposes.length > 0 && (
                <div className="fgroup">
                  <h6>Helps with</h6>
                  {allPurposes.map(p => (
                    <label key={p} className="ck">
                      <input type="checkbox" checked={prps.includes(p)} onChange={() => togglePrp(p)} />{p}
                    </label>
                  ))}
                </div>
              )}
              <div className="fgroup">
                <h6>Price</h6>
                {PRICE_BANDS.map(b => (
                  <label key={b.key} className="ck">
                    <input type="radio" name="price" checked={price === b.key} onChange={() => setPrice(b.key)} />{b.label}
                  </label>
                ))}
              </div>
            </aside>
            <div className="sb-backdrop" onClick={() => setDrawerOpen(false)} />

            <div>
              <div className="toolbar">
                <span className="count">
                  {isLoading && !listed.length ? "Loading products…" : <><b>{filtered.length}</b> {filtered.length === 1 ? "product" : "products"}{where}</>}
                </span>
                <div className="tb-right">
                  <button type="button" className="btn btn-light btn-sm filter-btn" onClick={() => setDrawerOpen(true)}>Filters</button>
                  <select className="select" aria-label="Sort by" value={sort} onChange={e => setSort(e.target.value)}>
                    {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              {pills.length > 0 && (
                <div className="active-filters">
                  {pills.map(p => <button key={p.key} type="button" aria-label={`Remove filter ${p.label}`} onClick={p.remove}>{p.label}</button>)}
                </div>
              )}

              <div className="products compact">
                {isLoading && !listed.length ? (
                  <div className="empty" style={{ gridColumn: "1/-1" }}><b>Loading the shop…</b>One moment.</div>
                ) : filtered.length === 0 ? (
                  <div className="empty" style={{ gridColumn: "1/-1" }}>
                    <b>Nothing matches these filters</b>Try a different category or price range.
                    {hasActiveFilters && <div style={{ marginTop: 16 }}><button type="button" className="btn btn-dark btn-sm" onClick={clearAll}>Clear filters</button></div>}
                  </div>
                ) : (
                  filtered.map((p, i) => (
                    <Fragment key={p.familyKey ?? p.id}>
                      {i === HELP_AFTER && <ShopHelp />}
                      <ProductCard product={p} index={i} rating />
                    </Fragment>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="trust4">
            <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M6 3h12l3 6-9 12L3 9Z" /><path d="M3 9h18" /></svg></span><div><b>Lab-certified</b><small>IGI / GIA reports for gemstones, X-ray for rudraksha</small></div></div>
            <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z" /><path d="M12 21v-4" /></svg></span><div><b>Energised in your name</b><small>Pran pratishtha by our pandits, on video</small></div></div>
            <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></span><div><b>Free chart check</b><small>An astrologer confirms it suits you before it ships</small></div></div>
            <div><span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg></span><div><b>Free shipping on every order</b><small>Insured, pan-India, 5–7 days</small></div></div>
          </div>
          <div style={{ height: 90 }} />
        </div>
    </div>
  );
}

function ShopHelp() {
  return (
    <Reveal className="shop-help">
      <span className="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></span>
      <div><b>Not sure which stone suits you?</b><p>A short consultation with an astrologer can save you from buying the wrong one.</p></div>
      <Link to="/consult" className="btn btn-dark btn-sm">Ask an astrologer <span className="arr">→</span></Link>
    </Reveal>
  );
}
