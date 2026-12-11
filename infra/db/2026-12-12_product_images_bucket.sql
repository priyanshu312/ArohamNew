-- Public bucket for product photos uploaded from the admin panel.
-- Only the backend (service role) writes; anyone can read via the public URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 8388608,
        array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
