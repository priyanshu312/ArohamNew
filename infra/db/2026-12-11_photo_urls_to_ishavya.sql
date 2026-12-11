-- Product photo URLs: nakshra.in now redirects to ishavya.com, so point the
-- stored URLs straight at ishavya.com (saves a redirect on every photo).
-- A backup of the old values is kept in backup_photo_urls_2026_12_11.
begin;

create table if not exists public.backup_photo_urls_2026_12_11 as
  select 'products'::text as source, id::text as row_id, img::text as img, images::text as images, null::text as items
    from public.products where img ilike '%nakshra.in%' or images::text ilike '%nakshra.in%'
  union all
  select 'user_carts', user_id::text, null, null, items::text from public.user_carts where items::text ilike '%nakshra.in%'
  union all
  select 'user_wishlists', user_id::text, null, null, items::text from public.user_wishlists where items::text ilike '%nakshra.in%';
alter table public.backup_photo_urls_2026_12_11 enable row level security;

update public.products set img = replace(img, 'https://nakshra.in/', 'https://ishavya.com/') where img ilike '%https://nakshra.in/%';
update public.products set images = replace(images::text, 'https://nakshra.in/', 'https://ishavya.com/')::jsonb where images::text ilike '%https://nakshra.in/%';
update public.user_carts set items = replace(items::text, 'https://nakshra.in/', 'https://ishavya.com/')::jsonb where items::text ilike '%https://nakshra.in/%';
update public.user_wishlists set items = replace(items::text, 'https://nakshra.in/', 'https://ishavya.com/')::jsonb where items::text ilike '%https://nakshra.in/%';

commit;
