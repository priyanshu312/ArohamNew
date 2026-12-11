-- Shiprocket's own order id, needed to cancel an order at Shiprocket before
-- pickup (its cancel API takes this id, not the shipment id we already store).
-- Additive and nullable: orders shipped before this have none and are
-- cancelled at Shiprocket by hand.
alter table public.orders add column if not exists shiprocket_order_id text;
