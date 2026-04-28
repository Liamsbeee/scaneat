-- ============================================================
-- ScanEat — Phase 2: Invites + Storage + member email helper
-- ============================================================

-- ─── restaurant_invites ───────────────────────────────────

CREATE TABLE public.restaurant_invites (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('kitchen', 'waiter')),
  invited_by    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, email)
);

CREATE INDEX idx_restaurant_invites_restaurant_id ON public.restaurant_invites(restaurant_id);
CREATE INDEX idx_restaurant_invites_email          ON public.restaurant_invites(LOWER(email));
CREATE INDEX idx_restaurant_invites_invited_by     ON public.restaurant_invites(invited_by);

ALTER TABLE public.restaurant_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners_manage_invites" ON public.restaurant_invites
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- ─── Trigger: materialize invites when invitee signs up ───

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.email IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.restaurant_members (restaurant_id, user_id, role, invited_email, invited_at, joined_at)
  SELECT i.restaurant_id, NEW.id, i.role, i.email, i.created_at, NOW()
  FROM public.restaurant_invites i
  WHERE LOWER(i.email) = LOWER(NEW.email)
    AND i.expires_at > NOW()
  ON CONFLICT (restaurant_id, user_id) DO NOTHING;

  DELETE FROM public.restaurant_invites
  WHERE LOWER(email) = LOWER(NEW.email);

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Helper: list members with their auth.users email ────
-- SECURITY DEFINER so it can read auth.users. Owner-gated inside the
-- function body. authenticated callers see only emails of their own
-- restaurant's members.

CREATE OR REPLACE FUNCTION public.get_member_emails(p_restaurant_id UUID)
RETURNS TABLE(member_id UUID, user_id UUID, email TEXT, role TEXT, joined_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT m.id, u.id, u.email, m.role, m.joined_at
  FROM public.restaurant_members m
  JOIN auth.users u ON u.id = m.user_id
  WHERE m.restaurant_id = p_restaurant_id
    AND public.is_restaurant_owner(p_restaurant_id)
  ORDER BY m.joined_at;
$$;

GRANT EXECUTE ON FUNCTION public.get_member_emails(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_member_emails(UUID) FROM anon, PUBLIC;

-- ─── Storage bucket: menu-images ──────────────────────────

INSERT INTO storage.buckets (id, name, public)
VALUES ('menu-images', 'menu-images', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Public read
CREATE POLICY "menu_images_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'menu-images');

-- Owner can write to {restaurant_id}/...
CREATE POLICY "menu_images_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "menu_images_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "menu_images_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );
