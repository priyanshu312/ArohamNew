-- Authors for the six agency articles (src/data/blogData.ts), alternating
-- between our two astrologers. Change any row to re-attribute a post.
insert into public.blog_post_authors (post_slug, astrologer_id) values
  ('sade-sati',       '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2'),
  ('real-rudraksha',  '621202b6-76ee-4f14-a209-686ac3eaeada'),
  ('manik',           '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2'),
  ('pran-pratishtha', '621202b6-76ee-4f14-a209-686ac3eaeada'),
  ('which-finger',    '09b39a85-fab4-4c1e-a73b-2bacfcfa1dc2'),
  ('first-consult',   '621202b6-76ee-4f14-a209-686ac3eaeada')
on conflict (post_slug) do update set astrologer_id = excluded.astrologer_id, updated_at = now();
