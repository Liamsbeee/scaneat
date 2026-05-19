-- ============================================================
-- ScanEat — Service hours + pause + auto-send-to-kitchen
-- ============================================================

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS service_hours_json    JSONB,
  ADD COLUMN IF NOT EXISTS is_paused             BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS auto_send_to_kitchen  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS timezone              TEXT NOT NULL DEFAULT 'Africa/Casablanca';

-- ─── Rewrite create_order to respect pause + service hours ──

CREATE OR REPLACE FUNCTION public.create_order(
  p_qr_token UUID,
  p_items    JSONB,
  p_note     TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table         public.tables%ROWTYPE;
  v_restaurant    public.restaurants%ROWTYPE;
  v_order_id      UUID;
  v_order_number  INTEGER;
  v_total         NUMERIC(10,2) := 0;
  v_item          JSONB;
  v_menu_item     public.menu_items%ROWTYPE;
  v_quantity      INTEGER;
  v_item_total    NUMERIC(10,2);
  v_day_key       TEXT;
  v_hours         JSONB;
  v_open_time     TEXT;
  v_close_time    TEXT;
  v_now_local     TIMESTAMPTZ;
  v_local_hhmm    TEXT;
  v_initial_ack   TIMESTAMPTZ;
BEGIN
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

  -- Pause guard
  IF v_restaurant.is_paused THEN
    RAISE EXCEPTION 'restaurant_paused' USING ERRCODE = 'P0010';
  END IF;

  -- Service-hours guard
  IF v_restaurant.service_hours_json IS NOT NULL THEN
    v_now_local  := NOW() AT TIME ZONE v_restaurant.timezone;
    v_day_key    := lower(to_char(v_now_local, 'dy'));
    v_local_hhmm := to_char(v_now_local, 'HH24:MI');
    v_hours      := v_restaurant.service_hours_json -> v_day_key;
    IF v_hours IS NULL OR jsonb_typeof(v_hours) <> 'array' OR jsonb_array_length(v_hours) <> 2 THEN
      RAISE EXCEPTION 'restaurant_closed' USING ERRCODE = 'P0011';
    END IF;
    v_open_time  := v_hours ->> 0;
    v_close_time := v_hours ->> 1;
    IF v_open_time IS NULL OR v_close_time IS NULL OR v_local_hhmm < v_open_time OR v_local_hhmm > v_close_time THEN
      RAISE EXCEPTION 'restaurant_closed' USING ERRCODE = 'P0011';
    END IF;
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Items required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in one order' USING ERRCODE = '22023';
  END IF;

  v_order_number := public.next_order_number(v_table.restaurant_id);

  -- When auto_send is TRUE the order is acknowledged at creation time so the
  -- KDS and the print bridge fire immediately. When FALSE the order waits in
  -- the "À valider" lane until staff taps Send.
  v_initial_ack := CASE WHEN v_restaurant.auto_send_to_kitchen THEN NOW() ELSE NULL END;

  INSERT INTO public.orders (restaurant_id, table_id, order_number, status, total_amount, customer_note, acknowledged_at)
  VALUES (v_table.restaurant_id, v_table.id, v_order_number, 'pending', 0, NULLIF(p_note, ''), v_initial_ack)
  RETURNING id INTO v_order_id;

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

  UPDATE public.orders SET total_amount = v_total WHERE id = v_order_id;
  UPDATE public.tables SET current_status = 'ordered' WHERE id = v_table.id;

  RETURN jsonb_build_object(
    'order_id',      v_order_id,
    'order_number',  v_order_number,
    'total_amount',  v_total,
    'currency',      v_restaurant.currency,
    'auto_sent',     v_restaurant.auto_send_to_kitchen
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) FROM PUBLIC;

-- ─── Helper: get_restaurant_open_status ──────────────────────
-- Used by the customer menu shell to render "Fermé" banner.

CREATE OR REPLACE FUNCTION public.get_restaurant_open_status(p_qr_token UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table       public.tables%ROWTYPE;
  v_restaurant  public.restaurants%ROWTYPE;
  v_day_key     TEXT;
  v_hours       JSONB;
  v_now_local   TIMESTAMPTZ;
  v_hhmm        TEXT;
  v_open_time   TEXT;
  v_close_time  TEXT;
BEGIN
  SELECT * INTO v_table FROM public.tables WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('open', false, 'reason', 'unknown');
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants WHERE id = v_table.restaurant_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('open', false, 'reason', 'inactive');
  END IF;

  IF v_restaurant.is_paused THEN
    RETURN jsonb_build_object('open', false, 'reason', 'paused');
  END IF;

  IF v_restaurant.service_hours_json IS NULL THEN
    RETURN jsonb_build_object('open', true);
  END IF;

  v_now_local := NOW() AT TIME ZONE v_restaurant.timezone;
  v_day_key   := lower(to_char(v_now_local, 'dy'));
  v_hhmm      := to_char(v_now_local, 'HH24:MI');
  v_hours     := v_restaurant.service_hours_json -> v_day_key;

  IF v_hours IS NULL OR jsonb_typeof(v_hours) <> 'array' OR jsonb_array_length(v_hours) <> 2 THEN
    RETURN jsonb_build_object('open', false, 'reason', 'closed', 'next_open', NULL);
  END IF;

  v_open_time  := v_hours ->> 0;
  v_close_time := v_hours ->> 1;
  IF v_hhmm < v_open_time OR v_hhmm > v_close_time THEN
    RETURN jsonb_build_object('open', false, 'reason', 'closed', 'open_at', v_open_time);
  END IF;

  RETURN jsonb_build_object('open', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_restaurant_open_status(UUID) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_restaurant_open_status(UUID) FROM PUBLIC;
