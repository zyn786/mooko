-- =============================================================================
-- Feedback: "what stood out" highlights and an optional guest photo.
-- Guests still never write directly: the public server action validates, rate-limits
-- and inserts with the service role (row) and uploads the photo (Storage).
-- =============================================================================

alter table public.feedback
  add column highlights text[] not null default '{}'
    check (highlights <@ array['food', 'service', 'vibe', 'space']::text[] and cardinality(highlights) <= 4),
  -- Object path in the private `feedback-photos` bucket: <restaurant_id>/<feedback_id>.<ext>
  add column photo_path text check (char_length(photo_path) <= 200);

-- Private bucket: only the server (service role) uploads; owners/managers read their own.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-photos', 'feedback-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy feedback_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'feedback-photos'
    and (
      (storage.foldername(name))[1] in (select r::text from app.my_restaurant_ids('{owner,manager}') as r)
      or (select app.is_super_admin())
    )
  );
