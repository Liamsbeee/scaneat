-- Add video_url to menu_items so each item can carry an optional looping clip
-- alongside its still photo. Templates ship pre-rendered videos; custom uploads
-- stay null in v1.
ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Replace get_menu_by_qr_token to expose video_url to the customer menu RPC.
-- Body is identical to the version in 0001_initial_schema.sql apart from the
-- added 'video_url' field on each item.
CREATE OR REPLACE FUNCTION public.get_menu_by_qr_token(p_qr_token UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'restaurant', jsonb_build_object(
      'id', r.id, 'name', r.name, 'logo_url', r.logo_url,
      'default_locale', r.default_locale, 'currency', r.currency, 'theme_accent', r.theme_accent
    ),
    'table', jsonb_build_object(
      'id', t.id, 'table_number', t.table_number, 'label', t.label, 'current_status', t.current_status
    ),
    'categories', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', c.id, 'name', c.name, 'display_order', c.display_order,
          'items', (
            SELECT COALESCE(jsonb_agg(
              jsonb_build_object(
                'id', i.id, 'name', i.name, 'description', i.description,
                'price', i.price, 'image_url', i.image_url,
                'video_url', i.video_url,
                'is_available', i.is_available, 'display_order', i.display_order
              ) ORDER BY i.display_order
            ), '[]'::jsonb)
            FROM public.menu_items i
            WHERE i.category_id = c.id AND i.restaurant_id = r.id AND i.is_available = TRUE
          )
        ) ORDER BY c.display_order
      ), '[]'::jsonb)
      FROM public.menu_categories c
      WHERE c.restaurant_id = r.id AND c.is_active = TRUE
    )
  )
  INTO v_result
  FROM public.tables t
  JOIN public.restaurants r ON r.id = t.restaurant_id
  WHERE t.qr_token = p_qr_token AND t.is_active = TRUE AND r.is_active = TRUE;

  RETURN v_result;
END;
$$;
