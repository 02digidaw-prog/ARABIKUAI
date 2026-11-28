/*
# Public read policy for level-images bucket

1. Storage
- Allows anyone (anon + authenticated) to READ objects in the public `level-images`
  bucket (level backgrounds and uploaded avatars shown to learners).
- Uploads happen only via trusted server code (service role), so no write policies.
*/

DROP POLICY IF EXISTS "Public can read level images" ON storage.objects;
CREATE POLICY "Public can read level images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'level-images');
