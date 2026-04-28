-- ============================================================
-- ScanEat — Security & Performance Fixes
-- Addresses: anon/authenticated SECURITY DEFINER exposure,
--            unindexed foreign keys, RLS auth.uid() init plan
-- ============================================================

-- ─── Lock down internal SECURITY DEFINER functions ────────
-- These should never be callable via PostgREST RPC. They are used
-- internally by RLS policies and triggers only.

REVOKE EXECUTE ON FUNCTION public.get_my_restaurant_ids()           FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_restaurant_owner(UUID)         FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_platform_admin()               FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_restaurant()           FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_updated_at()               FROM PUBLIC, anon, authenticated;

-- get_menu_by_qr_token IS meant for anon. Keep that grant; remove
-- the implicit PUBLIC grant so signed-in users go through RLS instead.
REVOKE EXECUTE ON FUNCTION public.get_menu_by_qr_token(UUID)        FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_menu_by_qr_token(UUID)        TO anon;

-- ─── Add missing foreign-key indexes ──────────────────────

CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id              ON public.restaurants(owner_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_subscription_plan_id  ON public.restaurants(subscription_plan_id);
CREATE INDEX IF NOT EXISTS idx_order_items_menu_item_id          ON public.order_items(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_table_id         ON public.service_requests(table_id);

-- ─── Wrap auth.uid() in subselects so PG evaluates once per query
-- (instead of once per row) — see the auth_rls_initplan advisor.

DROP POLICY IF EXISTS "restaurants_owner_insert" ON public.restaurants;
CREATE POLICY "restaurants_owner_insert" ON public.restaurants
  FOR INSERT
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL AND owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "platform_admins_self_read" ON public.platform_admins;
CREATE POLICY "platform_admins_self_read" ON public.platform_admins
  FOR SELECT
  USING (user_id = (SELECT auth.uid()));
