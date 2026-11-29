-- Allow multiple slot_bookings rows (multi-slot checkout) to share one Razorpay order ID.
alter table public.slot_bookings
  drop constraint if exists slot_bookings_razorpay_order_id_key;

create index if not exists slot_bookings_razorpay_order_idx
  on public.slot_bookings (razorpay_order_id)
  where razorpay_order_id is not null;
