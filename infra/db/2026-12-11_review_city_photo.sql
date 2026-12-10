-- Reviews: the reviewer's city and an optional photo.
--   * city is copied from the delivery address of the reviewer's own order for
--     the product, so customers are never asked for it.
--     The team may also set city by hand (service role / SQL editor).
--   * photo_url is set only by the team (service role / SQL), with the
--     customer's consent. Clients can't set or change it.
-- Re-creates product_reviews_normalize() from 2026-09-19_product_reviews.sql
-- with those two additions; the trigger itself is unchanged.

begin;

alter table public.product_reviews
  add column if not exists city text,
  add column if not exists photo_url text;

create or replace function public.product_reviews_normalize()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_name text;
  clean_name   text;
  order_city   text;
begin
  if tg_op = 'UPDATE' then
    -- A review cannot be moved to another product or another person.
    new.id         := old.id;
    new.product_id := old.product_id;
    new.user_id    := old.user_id;
    new.created_at := old.created_at;
  else
    new.user_id := coalesce(new.user_id, auth.uid());
  end if;

  select nullif(trim(u.full_name), '') into profile_name
    from public.users u where u.id = new.user_id::text;

  clean_name := nullif(trim(coalesce(new.display_name, '')), '');
  -- Nobody reviews as the shop, its staff, or a moderator.
  if clean_name ~* '(ishavya|nakshra|aroham|admin|official|support|moderator)' then
    clean_name := null;
  end if;
  new.display_name := left(coalesce(clean_name, profile_name, 'Ishavya Devotee'), 40);

  -- The badge is earned, not claimed: the reviewer has an order for this exact
  -- product that was not left unpaid, failed or cancelled.
  new.verified_purchase := exists (
    select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
     where oi.product_id = new.product_id
       and o.user_id = new.user_id::text -- orders.user_id is text, not uuid
       and o.status not in ('PENDING', 'PAYMENT_FAILED', 'CANCELLED')
  );

  -- City: from the delivery address of the reviewer's latest qualifying order
  -- for this product (shown as "Verified buyer · Pune"). Never typed by the user.
  select nullif(trim(coalesce(o.address->>'city', o.shipping_address->>'city')), '')
    into order_city
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where oi.product_id = new.product_id
     and o.user_id = new.user_id::text
     and o.status not in ('PENDING', 'PAYMENT_FAILED', 'CANCELLED')
   order by o.created_at desc
   limit 1;
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then
    -- A customer's write: the city comes only from their order, and they can't
    -- set a photo (the team adds one with their consent).
    new.city := left(order_city, 60);
    new.photo_url := case when tg_op = 'UPDATE' then old.photo_url else null end;
  else
    -- The team (service role / SQL editor) may set the city by hand.
    new.city := left(coalesce(nullif(trim(new.city), ''), order_city), 60);
  end if;

  new.updated_at := now();
  return new;
end $$;

revoke execute on function public.product_reviews_normalize() from public, anon, authenticated;

-- Fill in the city for existing reviews (the trigger runs on update).
update public.product_reviews set updated_at = now();

commit;
