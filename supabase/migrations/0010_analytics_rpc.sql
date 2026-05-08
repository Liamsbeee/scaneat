-- ============================================================
-- ScanEat — Phase 5B: Analytics RPC
-- ============================================================
-- Returns four data shapes for the analytics dashboard in a
-- single round-trip. Caller must be the restaurant owner.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_restaurant_analytics(
  p_restaurant_id UUID,
  p_days          INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_from   DATE  := CURRENT_DATE - (p_days - 1);
  v_result JSONB;
BEGIN
  IF NOT public.is_restaurant_owner(p_restaurant_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT jsonb_build_object(
    -- ── Summary totals for the period ─────────────────────
    'summary', (
      SELECT jsonb_build_object(
        'total_orders',    COUNT(id)::int,
        'total_revenue',   COALESCE(SUM(total_amount), 0),
        'avg_order_value', COALESCE(ROUND(AVG(total_amount), 2), 0)
      )
      FROM public.orders
      WHERE restaurant_id = p_restaurant_id
        AND status <> 'cancelled'
        AND created_at::date >= v_from
    ),

    -- ── Revenue + order count per day (full date range) ───
    'daily', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'date',    gs.day::text,
          'revenue', COALESCE(agg.revenue, 0),
          'orders',  COALESCE(agg.orders, 0)
        ) ORDER BY gs.day
      ), '[]'::jsonb)
      FROM generate_series(v_from, CURRENT_DATE, '1 day'::interval) AS gs(day)
      LEFT JOIN (
        SELECT
          created_at::date                 AS d,
          SUM(total_amount)                AS revenue,
          COUNT(*)::int                    AS orders
        FROM public.orders
        WHERE restaurant_id = p_restaurant_id
          AND status <> 'cancelled'
          AND created_at::date >= v_from
        GROUP BY created_at::date
      ) agg ON agg.d = gs.day::date
    ),

    -- ── Top 5 items by quantity sold ──────────────────────
    'top_items', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'name',    sub.item_name,
          'qty',     sub.qty,
          'revenue', sub.revenue
        )
      ), '[]'::jsonb)
      FROM (
        SELECT
          oi.name                        AS item_name,
          SUM(oi.quantity)::int          AS qty,
          SUM(oi.price * oi.quantity)    AS revenue
        FROM public.order_items oi
        JOIN public.orders o ON o.id = oi.order_id
        WHERE o.restaurant_id = p_restaurant_id
          AND o.status <> 'cancelled'
          AND o.created_at::date >= v_from
        GROUP BY oi.name
        ORDER BY SUM(oi.quantity) DESC
        LIMIT 5
      ) sub
    ),

    -- ── Order count by hour of day (0-23) ─────────────────
    'hourly', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'hour',   gs.hour,
          'orders', COALESCE(agg.cnt, 0)
        ) ORDER BY gs.hour
      ), '[]'::jsonb)
      FROM generate_series(0, 23) AS gs(hour)
      LEFT JOIN (
        SELECT
          EXTRACT(HOUR FROM created_at)::int AS h,
          COUNT(*)::int                      AS cnt
        FROM public.orders
        WHERE restaurant_id = p_restaurant_id
          AND status <> 'cancelled'
          AND created_at::date >= v_from
        GROUP BY h
      ) agg ON agg.h = gs.hour
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT  EXECUTE ON FUNCTION public.get_restaurant_analytics(UUID, INTEGER) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_restaurant_analytics(UUID, INTEGER) FROM anon, PUBLIC;
