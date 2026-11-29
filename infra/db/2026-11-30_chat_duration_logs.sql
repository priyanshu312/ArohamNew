-- Duration logs per consultation round and booked slot window.
-- Allows summing multiple start/end chat rounds within one slot window
-- (e.g. 10:00 AM - 12:00 PM) separately from another (e.g. 2:00 PM - 4:00 PM).

create table if not exists public.chat_duration_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id text not null,
  astrologer_id uuid not null references public.astrologers(id) on delete cascade,
  slot_start timestamptz,
  slot_end timestamptz,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_secs integer not null check (duration_secs >= 0),
  created_at timestamptz not null default now()
);

create index if not exists chat_duration_logs_session_idx
  on public.chat_duration_logs (session_id, ended_at desc);

create index if not exists chat_duration_logs_slot_idx
  on public.chat_duration_logs (user_id, astrologer_id, slot_start, slot_end);

alter table public.chat_duration_logs enable row level security;
revoke all on public.chat_duration_logs from anon, authenticated;
