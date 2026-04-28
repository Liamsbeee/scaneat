-- ============================================================
-- ScanEat — Tighten storage listing
--
-- The broad SELECT policy on storage.objects for the menu-images
-- bucket (added in 0004) lets any client enumerate every file in
-- the bucket. For a public bucket, direct URL access works WITHOUT
-- a SELECT policy — only listing requires one. Drop it. Owners
-- never need to list because they store the URL in menu_items.image_url.
-- ============================================================

DROP POLICY IF EXISTS "menu_images_public_read" ON storage.objects;
