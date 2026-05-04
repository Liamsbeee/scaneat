-- Public menu RPCs must be callable by both anon (real customers) and
-- authenticated (owners / staff testing their own menu while logged in).
-- The security boundary is the QR token validation inside each SECURITY DEFINER
-- function — the role restriction was causing 403s for logged-in users.

GRANT EXECUTE ON FUNCTION public.get_menu_by_qr_token(UUID)              TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_order_status(UUID, UUID)             TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT)          TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_service_request(UUID, TEXT, TEXT) TO authenticated;
