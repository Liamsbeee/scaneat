-- Supabase Realtime's WALRUS engine (realtime.apply_rls) runs as
-- supabase_realtime_admin when evaluating RLS before broadcasting
-- postgres_changes to subscribers. Any helper function referenced by
-- an RLS policy must be executable by that role.

GRANT EXECUTE ON FUNCTION public.get_my_restaurant_ids()      TO supabase_realtime_admin;
GRANT EXECUTE ON FUNCTION public.is_restaurant_owner(UUID)    TO supabase_realtime_admin;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()          TO supabase_realtime_admin;
