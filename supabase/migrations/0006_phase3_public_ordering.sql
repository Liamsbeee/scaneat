-- ============================================================
-- ScanEat — Phase 3: Public Ordering + Service Requests
-- ============================================================

-- ─── Helper: next order number per restaurant ────────────

CREATE OR REPLACE FUNCTION public.next_order_number(p_restaurant_id UUID)
RETURNS INTEGER LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT COALESCE(MAX(order_number), 0) + 1
  FROM public.orders
  WHERE restaurant_id = p_restaurant_id;
$$;
REVOKE EXECUTE ON FUNCTION public.next_order_number(UUID) FROM PUBLIC, anon, authenticated;

-- ─── Public: create_order ───────────────────────────────
-- p_items shape: jsonb array of {menu_item_id uuid, quantity int, note text?}

CREATE OR REPLACE FUNCTION public.create_order(
  p_qr_token UUID,
  p_items    JSONB,
  p_note     TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table        public.tables%ROWTYPE;
  v_restaurant   public.restaurants%ROWTYPE;
  v_order_id     UUID;
  v_order_number INTEGER;
  v_total        NUMERIC(10,2) := 0;
  v_item         JSONB;
  v_menu_item    public.menu_items%ROWTYPE;
  v_quantity     INTEGER;
  v_item_total   NUMERIC(10,2);
BEGIN
  -- Resolve table from qr_token
  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR token' USING ERRCODE = '42704';
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants
    WHERE id = v_table.restaurant_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant inactive' USING ERRCODE = '42704';
  END IF;

  -- Validate items array
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Items required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in one order' USING ERRCODE = '22023';
  END IF;

  -- Allocate the order
  v_order_number := public.next_order_number(v_table.restaurant_id);
  INSERT INTO public.orders (restaurant_id, table_id, order_number, status, total_amount, customer_note)
  VALUES (v_table.restaurant_id, v_table.id, v_order_number, 'pending', 0, NULLIF(p_note, ''))
  RETURNING id INTO v_order_id;

  -- Insert items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO v_menu_item FROM public.menu_items
      WHERE id = (v_item->>'menu_item_id')::uuid
        AND restaurant_id = v_table.restaurant_id
        AND is_available = TRUE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Item % not available', v_item->>'menu_item_id' USING ERRCODE = '22023';
    END IF;

    v_quantity := COALESCE((v_item->>'quantity')::int, 1);
    IF v_quantity < 1 OR v_quantity > 99 THEN
      RAISE EXCEPTION 'Invalid quantity' USING ERRCODE = '22023';
    END IF;

    v_item_total := v_menu_item.price * v_quantity;
    v_total := v_total + v_item_total;

    INSERT INTO public.order_items (order_id, menu_item_id, name, price, quantity, note)
    VALUES (
      v_order_id, v_menu_item.id, v_menu_item.name, v_menu_item.price,
      v_quantity, NULLIF(v_item->>'note', '')
    );
  END LOOP;

  -- Update total + table status
  UPDATE public.orders SET total_amount = v_total WHERE id = v_order_id;
  UPDATE public.tables SET current_status = 'ordered' WHERE id = v_table.id;

  RETURN jsonb_build_object(
    'order_id',      v_order_id,
    'order_number',  v_order_number,
    'total_amount',  v_total,
    'currency',      v_restaurant.currency
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) FROM PUBLIC, authenticated;

-- ─── Public: create_service_request ─────────────────────

CREATE OR REPLACE FUNCTION public.create_service_request(
  p_qr_token UUID,
  p_type     TEXT,
  p_note     TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table public.tables%ROWTYPE;
  v_id    UUID;
BEGIN
  IF p_type NOT IN ('call_waiter', 'request_bill', 'request_water') THEN
    RAISE EXCEPTION 'Invalid type' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR token' USING ERRCODE = '42704';
  END IF;

  INSERT INTO public.service_requests (restaurant_id, table_id, type, status, note)
  VALUES (v_table.restaurant_id, v_table.id, p_type, 'open', NULLIF(p_note, ''))
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_service_request(UUID, TEXT, TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION public.create_service_request(UUID, TEXT, TEXT) FROM PUBLIC, authenticated;

-- ─── Public: get_order_status (anon polls until Phase 4 brings realtime) ────

CREATE OR REPLACE FUNCTION public.get_order_status(p_order_id UUID, p_qr_token UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_table public.tables%ROWTYPE;
BEGIN
  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT * INTO v_order FROM public.orders
    WHERE id = p_order_id AND table_id = v_table.id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  RETURN jsonb_build_object(
    'order_number',    v_order.order_number,
    'status',          v_order.status,
    'total_amount',    v_order.total_amount,
    'created_at',      v_order.created_at,
    'acknowledged_at', v_order.acknowledged_at,
    'ready_at',        v_order.ready_at,
    'served_at',       v_order.served_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_status(UUID, UUID) TO anon;
REVOKE EXECUTE ON FUNCTION public.get_order_status(UUID, UUID) FROM PUBLIC, authenticated;
