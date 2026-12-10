-- Blog post authors: which astrologer wrote each post.
-- Posts themselves live in apps/web/src/data/blogData.ts; this table only
-- links a post (by slug) to an astrologer, so changing a post's author is a
-- row update here, with no deploy. The site shows that astrologer's current
-- name and photo, or the post's built-in author when there's no row.

create table if not exists public.blog_post_authors (
  post_slug     text primary key,
  astrologer_id uuid references public.astrologers(id) on delete set null,
  updated_at    timestamptz not null default now()
);

alter table public.blog_post_authors enable row level security;

drop policy if exists blog_post_authors_read on public.blog_post_authors;
create policy blog_post_authors_read on public.blog_post_authors
  for select to anon, authenticated using (true);
-- No insert/update/delete policies: only the service role (admin, SQL) changes it.

insert into public.blog_post_authors (post_slug, astrologer_id) values
  ('nepal-origin-5-mukhi-rudraksha-bead-guide', '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2'), -- Manish Dhiman
  ('grah-shanti-yantra-black-tourmaline-guide', '621202b6-76ee-4f14-a209-686ac3eaeada'), -- Priyanshu Astro
  ('dhan-yog-necklace-wealth-attraction',       '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2'), -- Manish Dhiman
  ('khatu-shyam-murti-glass-dome-guide',        '621202b6-76ee-4f14-a209-686ac3eaeada')  -- Priyanshu Astro
on conflict (post_slug) do nothing;
