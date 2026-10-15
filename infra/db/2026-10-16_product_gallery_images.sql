-- The product page has always drawn a five-slide gallery — "Front View",
-- "Detail View", "In Use", "Packaging", "Certificate" — with dots, swipe and a
-- thumbnail row. Every one of those slides rendered the same `img`, so a
-- shopper who swiped to "Certificate" saw the front shot again. The labels were
-- a promise the data could not keep: `products` has one image column.
--
-- `images` is the real gallery: an ordered list of photo URLs for a product.
-- `img` stays exactly what it was — the single photo the shop grid, cart,
-- order history, search and the admin portal read — and is also the first
-- entry here, so the gallery opens on the same picture the shopper clicked.
-- A product with no gallery keeps an empty array and falls back to `img`,
-- which is every product except the ones photographed for a gallery.
alter table public.products
  add column if not exists images jsonb not null default '[]'::jsonb;

-- Reads go through the table-level grants products already has, so the new
-- column needs no grant of its own. This is here as the check, not the fix:
-- it fails loudly if products is ever switched to column-level grants.
do $$
begin
  if not has_column_privilege('anon', 'public.products', 'images', 'select') then
    raise exception 'anon cannot select products.images — grant it before deploying';
  end if;
  if not has_column_privilege('authenticated', 'public.products', 'images', 'select') then
    raise exception 'authenticated cannot select products.images — grant it before deploying';
  end if;
end $$;

-- The Baglamukhi Yantra Pendant, reshot in October 2026: each metal was
-- photographed straight on, at an angle, and from the back showing its
-- hallmark. The straight-on shot keeps the filename the listing already
-- pointed at, so `img` — and every grid, cart and past order reading it —
-- needs no change; the other two are new files beside it.
--
-- Gold (9 g and 3 g are the same pendant at two weights, so they share a set).
update public.products
set images = jsonb_build_array(
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-gold.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-gold-2.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-gold-3.jpg'
)
where id in (28, 29);

-- Brass.
update public.products
set images = jsonb_build_array(
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-brass.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-brass-2.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-brass-3.jpg'
)
where id = 31;

-- Silver.
update public.products
set images = jsonb_build_array(
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-silver.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-silver-2.jpg',
  'https://nakshra.in/images/products/baglamukhi-yantra-pendant-silver-3.jpg'
)
where id = 30;

-- Nothing else in the catalogue is photographed for a gallery yet, so every
-- other product keeps an empty array and shows its single `img` as before.
-- After this runs, exactly four rows — 28, 29, 30, 31 — have a gallery.
