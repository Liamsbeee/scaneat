-- ============================================================
-- ScanEat — Restore RLS helper grants
--
-- 0002 over-revoked: it pulled EXECUTE on the policy helpers from
-- the `authenticated` role. RLS policy bodies execute as the calling
-- role, so revoking EXECUTE made every owner/member SELECT return 0
-- rows (the helper call inside the policy silently failed).
--
-- These three helpers are safe to expose via PostgREST because each
-- one returns only the caller's own data (filtered by auth.uid()).
-- The trigger functions (handle_new_restaurant, handle_updated_at)
-- stay revoked — calling them directly would let anyone insert
-- membership rows or break invariants.
-- ============================================================

GRANT EXECUTE ON FUNCTION public.get_my_restaurant_ids()    TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_restaurant_owner(UUID)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()        TO authenticated;
