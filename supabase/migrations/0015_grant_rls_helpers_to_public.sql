-- WALRUS (Supabase Realtime's RLS authorization engine) was failing with
-- "permission denied for function get_my_restaurant_ids" on every Realtime
-- event, silently dropping all postgres_changes broadcasts to the KDS,
-- waiter board, and dashboard live counters — forcing staff to refresh
-- the page to see new orders.
--
-- The function was already granted to authenticated and supabase_realtime_admin
-- (migrations 0003 and 0009), but the role WALRUS actually uses at the moment
-- of policy evaluation is something else we haven't enumerated. Since these
-- three helpers are SECURITY DEFINER and only return auth.uid()-filtered data
-- (an anon caller with no JWT gets zero rows), granting EXECUTE to PUBLIC is
-- safe and eliminates any role-mismatch possibility.

GRANT EXECUTE ON FUNCTION public.get_my_restaurant_ids()    TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_restaurant_owner(UUID)  TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()        TO PUBLIC;
