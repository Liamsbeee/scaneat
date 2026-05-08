-- Public bucket for the curated Moroccan menu templates' AI-generated MP4s
-- and (optionally) still photos. Public read for everyone (anon + auth);
-- writes are service-role only — the offline generation script uploads.

INSERT INTO storage.buckets (id, name, public)
VALUES ('menu-template-media', 'menu-template-media', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "menu_template_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'menu-template-media');
