-- ============================================================
-- Phase 4: Staff Realtime + Status Transition RPCs
-- ============================================================

-- Enable Realtime for staff dashboards.
-- Members already have SELECT access via existing RLS policies
-- (members_read_orders, members_read_service_requests).
-- Supabase Realtime uses those same policies to filter broadcasts.
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests;

-- ─── update_order_status ─────────────────────────────────────
-- Validates the state-machine transition, updates the row, and
-- populates the relevant timestamp field atomically.
-- Valid transitions:
--   pending → acknowledged | cancelled
--   acknowledged → preparing | cancelled
--   preparing → ready | cancelled
--   ready → served | cancelled
CREATE OR REPLACE FUNCTION public.update_order_status(
  p_order_id   UUID,
  p_new_status TEXT
)
RETURNS public.orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
  v_now   TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND restaurant_id IN (SELECT public.get_my_restaurant_ids());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or access denied';
  END IF;

  IF NOT (
    (v_order.status = 'pending'      AND p_new_status IN ('acknowledged', 'cancelled')) OR
    (v_order.status = 'acknowledged' AND p_new_status IN ('preparing',    'cancelled')) OR
    (v_order.status = 'preparing'    AND p_new_status IN ('ready',        'cancelled')) OR
    (v_order.status = 'ready'        AND p_new_status IN ('served',       'cancelled'))
  ) THEN
    RAISE EXCEPTION 'Invalid transition: % → %', v_order.status, p_new_status;
  END IF;

  UPDATE public.orders SET
    status          = p_new_status,
    acknowledged_at = CASE WHEN p_new_status = 'acknowledged' THEN v_now ELSE acknowledged_at END,
    ready_at        = CASE WHEN p_new_status = 'ready'        THEN v_now ELSE ready_at        END,
    served_at       = CASE WHEN p_new_status = 'served'       THEN v_now ELSE served_at       END,
    cancelled_at    = CASE WHEN p_new_status = 'cancelled'    THEN v_now ELSE cancelled_at    END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_order_status(UUID, TEXT) TO authenticated;

-- ─── update_service_request_status ───────────────────────────
-- Valid transitions:
--   open → acknowledged | resolved
--   acknowledged → resolved
CREATE OR REPLACE FUNCTION public.update_service_request_status(
  p_request_id UUID,
  p_new_status TEXT
)
RETURNS public.service_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_req public.service_requests;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_req
  FROM public.service_requests
  WHERE id = p_request_id
    AND restaurant_id IN (SELECT public.get_my_restaurant_ids());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service request not found or access denied';
  END IF;

  IF NOT (
    (v_req.status = 'open'         AND p_new_status IN ('acknowledged', 'resolved')) OR
    (v_req.status = 'acknowledged' AND p_new_status = 'resolved')
  ) THEN
    RAISE EXCEPTION 'Invalid transition: % → %', v_req.status, p_new_status;
  END IF;

  UPDATE public.service_requests SET
    status          = p_new_status,
    acknowledged_at = CASE WHEN p_new_status = 'acknowledged' THEN v_now ELSE acknowledged_at END,
    resolved_at     = CASE WHEN p_new_status = 'resolved'     THEN v_now ELSE resolved_at     END
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_service_request_status(UUID, TEXT) TO authenticated;
