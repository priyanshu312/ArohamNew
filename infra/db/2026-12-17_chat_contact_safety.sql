-- Chat safety: hide contact details in consultation chats and record
-- astrologers' attempts to share them.
-- Plan: docs/astrologers/astrologer-improvements-plan.md (PR 2).
--
-- Why a database trigger: astrologers' messages can be saved straight from the
-- browser and customers' through the backend. A trigger on chat_messages covers
-- both, and the chat (realtime and history) only ever sees the hidden version.
--
-- Tested by backend/tests/chatContactSafety.test.js, which runs this whole file
-- in an in-memory Postgres (PGlite) and checks sample messages, including the
-- ones that must NOT be hidden (birth dates, times, coordinates, prices).

-- 1. Attempts, one row per astrologer message that had contact details.
--    original_text is kept only here, for the admin review, and only for
--    astrologers' messages. Only the backend (service role) can read it.
create table if not exists public.chat_contact_flags (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  session_id uuid not null,
  astrologer_id uuid not null references public.astrologers(id) on delete cascade,
  kinds text[] not null,
  original_text text not null,
  created_at timestamptz not null default now()
);
create index if not exists chat_contact_flags_astrologer_idx
  on public.chat_contact_flags (astrologer_id, created_at desc);
alter table public.chat_contact_flags enable row level security;
revoke all on public.chat_contact_flags from anon, authenticated;

-- 2. The rules. Returns the message with contact details replaced, and what
--    was found: link, email, upi, handle, phone, number (hidden) and mention
--    (counted, not hidden: "WhatsApp", "call me", "my number"...).
create or replace function public.chat_contact_scan(input text, out masked text, out kinds text[])
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  marker constant text := '[hidden by Ishavya]';
  -- Applied in this order; each pattern is case-insensitive.
  rules constant text[] := array[
    -- WhatsApp, Telegram, Instagram, Facebook and Messenger links
    'link',   '(?<![[:alnum:]_.@/-])(https?://)?(www\.)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|whatsapp\.com|t\.me|telegram\.me|telegram\.dog|instagram\.com|instagr\.am|facebook\.com|fb\.com|fb\.me|m\.me)(?![[:alnum:]-])(/[^[:space:]]*)?',
    -- name@example.com
    'email',  '(?<![[:alnum:]._%+-])[[:alnum:]._%+-]+@[[:alnum:]-]+(\.[[:alnum:]-]+)*\.[[:alpha:]]{2,}',
    -- UPI IDs: name@okhdfc, 98765@ybl, name@paytm
    'upi',    '(?<![[:alnum:]._-])[[:alnum:]._-]{2,}@[[:alpha:]]{2,}(?![[:alnum:].])',
    -- social handles: @name
    'handle', '(?<![[:alnum:]_])@[[:alnum:]_.]{3,}',
    -- Indian mobile numbers: optional +91 or 0, 10 digits starting 6-9,
    -- single spaces or dashes allowed anywhere between digits
    'phone',  '(?<![0-9])(\+?91[ -]?|0)?[6-9]([ -]?[0-9]){9}(?![ -]?[0-9])',
    -- any other run of 10 or more digits (other phones, bank accounts)
    'number', '[0-9]{10,}'
  ];
  mentions constant text := '\m(whats ?app|watsapp|whatsap|telegram|insta|instagram|facebook|signal app|call me|my number|phone number|mobile number|contact number|dm me|gmail|e-?mail me)\M';
  next_text text;
  i int;
begin
  masked := input;
  kinds := '{}';
  if input is null or input = '' then
    return;
  end if;
  for i in 1 .. array_length(rules, 1) by 2 loop
    next_text := regexp_replace(masked, rules[i + 1], marker, 'gi');
    if next_text is distinct from masked then
      masked := next_text;
      kinds := kinds || rules[i];
    end if;
  end loop;
  if masked ~* mentions then
    kinds := kinds || 'mention'::text;
  end if;
end
$$;
revoke all on function public.chat_contact_scan(text) from public, anon, authenticated;

-- 3. The trigger: hide in both text columns; record astrologers' attempts.
--    Recording never blocks the message: if it fails, the message is still
--    saved (hidden) and Postgres logs a warning.
create or replace function public.chat_messages_hide_contacts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  scan_text record;
  scan_message record;
  found text[];
  original text;
  session_astrologer text;
begin
  if tg_op = 'UPDATE'
     and new.text is not distinct from old.text
     and new.message_text is not distinct from old.message_text then
    return new;
  end if;

  original := coalesce(new.text, new.message_text);
  select * into scan_text from public.chat_contact_scan(new.text);
  select * into scan_message from public.chat_contact_scan(new.message_text);
  new.text := scan_text.masked;
  new.message_text := scan_message.masked;

  found := array(
    select distinct k
    from unnest(coalesce(scan_text.kinds, '{}') || coalesce(scan_message.kinds, '{}')) as k
    order by 1
  );

  if cardinality(found) > 0 and coalesce(new.sender, new.sender_type) = 'astrologer' then
    begin
      select s.astrologer_id into session_astrologer
      from public.chat_sessions s
      where s.id = new.session_id;
      insert into public.chat_contact_flags (message_id, session_id, astrologer_id, kinds, original_text)
      values (new.id, new.session_id, session_astrologer::uuid, found, original);
    exception when others then
      raise warning 'chat_contact_flags: could not record attempt for message %: %', new.id, sqlerrm;
    end;
  end if;

  return new;
end
$$;
revoke all on function public.chat_messages_hide_contacts() from public, anon, authenticated;

drop trigger if exists chat_messages_hide_contacts on public.chat_messages;
create trigger chat_messages_hide_contacts
  before insert or update of text, message_text on public.chat_messages
  for each row execute function public.chat_messages_hide_contacts();
