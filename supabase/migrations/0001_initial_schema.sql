-- ============================================================
-- ScanEat v1 — Initial Schema
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── TABLES ───────────────────────────────────────────────

CREATE TABLE public.subscription_plans (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name             TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  max_tables       INTEGER NOT NULL,  -- -1 = unlimited
  max_menu_items   INTEGER NOT NULL,  -- -1 = unlimited
  features         JSONB NOT NULL DEFAULT '[]',
  monthly_price_mad NUMERIC(10,2) NOT NULL DEFAULT 0,
  yearly_price_mad  NUMERIC(10,2) NOT NULL DEFAULT 0,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.restaurants (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id                UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name                    TEXT NOT NULL,
  slug                    TEXT UNIQUE,
  logo_url                TEXT,
  default_locale          TEXT NOT NULL DEFAULT 'fr'
    CHECK (default_locale IN ('ar-MA', 'fr', 'en')),
  currency                TEXT NOT NULL DEFAULT 'MAD',
  theme_accent            TEXT,
  subscription_plan_id    UUID REFERENCES public.subscription_plans(id),
  subscription_tier       TEXT NOT NULL DEFAULT 'basic',
  subscription_status     TEXT NOT NULL DEFAULT 'trial'
    CHECK (subscription_status IN ('trial', 'active', 'expired', 'cancelled')),
  subscription_expires_at TIMESTAMPTZ,
  is_active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.platform_admins (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.restaurant_members (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('owner', 'kitchen', 'waiter')),
  invited_email TEXT,
  invited_at    TIMESTAMPTZ,
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, user_id)
);

CREATE TABLE public.tables (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number  INTEGER NOT NULL,
  qr_token      UUID NOT NULL DEFAULT uuid_generate_v4() UNIQUE,
  label         TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  current_status TEXT NOT NULL DEFAULT 'free'
    CHECK (current_status IN ('free', 'seated', 'ordered', 'awaiting_bill')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, table_number)
);

CREATE TABLE public.menu_categories (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name          JSONB NOT NULL DEFAULT '{}',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.menu_items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id   UUID REFERENCES public.menu_categories(id) ON DELETE SET NULL,
  name          JSONB NOT NULL DEFAULT '{}',
  description   JSONB NOT NULL DEFAULT '{}',
  price         NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  image_url     TEXT,
  image_source  TEXT NOT NULL DEFAULT 'uploaded'
    CHECK (image_source IN ('uploaded', 'ai_generated', 'stock')),
  is_available  BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.orders (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id  UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_id       UUID NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE,
  order_number   INTEGER NOT NULL,
  status         TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'acknowledged', 'preparing', 'ready', 'served', 'cancelled')),
  total_amount   NUMERIC(10,2) NOT NULL DEFAULT 0,
  customer_note  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  ready_at       TIMESTAMPTZ,
  served_at      TIMESTAMPTZ,
  cancelled_at   TIMESTAMPTZ
);

CREATE TABLE public.order_items (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id     UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  name         JSONB NOT NULL DEFAULT '{}',
  price        NUMERIC(10,2) NOT NULL,
  quantity     INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  note         TEXT
);

CREATE TABLE public.service_requests (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_id      UUID NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE,
  type          TEXT NOT NULL
    CHECK (type IN ('call_waiter', 'request_bill', 'request_water')),
  status        TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'acknowledged', 'resolved')),
  note          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at   TIMESTAMPTZ
);

CREATE TABLE public.daily_metrics (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  date          DATE NOT NULL,
  order_count   INTEGER NOT NULL DEFAULT 0,
  revenue       NUMERIC(10,2) NOT NULL DEFAULT 0,
  avg_ticket    NUMERIC(10,2) NOT NULL DEFAULT 0,
  top_items     JSONB NOT NULL DEFAULT '[]',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, date)
);

-- ─── INDEXES ──────────────────────────────────────────────

CREATE INDEX idx_restaurant_members_user_id       ON public.restaurant_members(user_id);
CREATE INDEX idx_restaurant_members_restaurant_id ON public.restaurant_members(restaurant_id);
CREATE INDEX idx_tables_restaurant_id             ON public.tables(restaurant_id);
CREATE INDEX idx_tables_qr_token                  ON public.tables(qr_token);
CREATE INDEX idx_menu_categories_restaurant_id    ON public.menu_categories(restaurant_id);
CREATE INDEX idx_menu_items_restaurant_id         ON public.menu_items(restaurant_id);
CREATE INDEX idx_menu_items_category_id           ON public.menu_items(category_id);
CREATE INDEX idx_orders_restaurant_id             ON public.orders(restaurant_id);
CREATE INDEX idx_orders_table_id                  ON public.orders(table_id);
CREATE INDEX idx_orders_status                    ON public.orders(status);
CREATE INDEX idx_order_items_order_id             ON public.order_items(order_id);
CREATE INDEX idx_service_requests_restaurant_id   ON public.service_requests(restaurant_id);
CREATE INDEX idx_service_requests_status          ON public.service_requests(status);
CREATE INDEX idx_daily_metrics_restaurant_date    ON public.daily_metrics(restaurant_id, date);

-- ─── HELPER FUNCTIONS (SECURITY DEFINER) ──────────────────

CREATE OR REPLACE FUNCTION public.get_my_restaurant_ids()
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT restaurant_id FROM public.restaurant_members WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_owner(p_restaurant_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.restaurant_members
    WHERE user_id = auth.uid() AND restaurant_id = p_restaurant_id AND role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid());
$$;

-- ─── TRIGGER: auto-add owner to restaurant_members ────────

CREATE OR REPLACE FUNCTION public.handle_new_restaurant()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.restaurant_members (restaurant_id, user_id, role, joined_at)
  VALUES (NEW.id, NEW.owner_id, 'owner', NOW())
  ON CONFLICT (restaurant_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_restaurant_created
  AFTER INSERT ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_restaurant();

-- ─── TRIGGER: updated_at ──────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

CREATE TRIGGER set_restaurants_updated_at     BEFORE UPDATE ON public.restaurants     FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER set_tables_updated_at          BEFORE UPDATE ON public.tables          FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER set_menu_categories_updated_at BEFORE UPDATE ON public.menu_categories FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER set_menu_items_updated_at      BEFORE UPDATE ON public.menu_items      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER set_daily_metrics_updated_at   BEFORE UPDATE ON public.daily_metrics   FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─── PUBLIC RPC: menu by qr_token (anon access) ───────────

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

GRANT EXECUTE ON FUNCTION public.get_menu_by_qr_token(UUID) TO anon;

-- ─── ROW LEVEL SECURITY ───────────────────────────────────

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_metrics      ENABLE ROW LEVEL SECURITY;

-- subscription_plans: public read
CREATE POLICY "plans_public_read" ON public.subscription_plans
  FOR SELECT USING (is_active = TRUE);

-- restaurants
CREATE POLICY "restaurants_member_read" ON public.restaurants
  FOR SELECT USING (
    id IN (SELECT public.get_my_restaurant_ids())
    OR public.is_platform_admin()
  );
CREATE POLICY "restaurants_owner_insert" ON public.restaurants
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND owner_id = auth.uid());
CREATE POLICY "restaurants_owner_update" ON public.restaurants
  FOR UPDATE USING (public.is_restaurant_owner(id) OR public.is_platform_admin());

-- platform_admins: only self-read
CREATE POLICY "platform_admins_self_read" ON public.platform_admins
  FOR SELECT USING (user_id = auth.uid());

-- restaurant_members
CREATE POLICY "members_read" ON public.restaurant_members
  FOR SELECT USING (
    restaurant_id IN (SELECT public.get_my_restaurant_ids())
    OR public.is_platform_admin()
  );
CREATE POLICY "owners_manage_members" ON public.restaurant_members
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- tables
CREATE POLICY "members_read_tables" ON public.tables
  FOR SELECT USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));
CREATE POLICY "owners_manage_tables" ON public.tables
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- menu_categories
CREATE POLICY "members_read_categories" ON public.menu_categories
  FOR SELECT USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));
CREATE POLICY "owners_manage_categories" ON public.menu_categories
  FOR ALL USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- menu_items
CREATE POLICY "members_read_items" ON public.menu_items
  FOR SELECT USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));
CREATE POLICY "owners_manage_items" ON public.menu_items
  FOR ALL USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- orders
CREATE POLICY "members_read_orders" ON public.orders
  FOR SELECT USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));
CREATE POLICY "members_update_orders" ON public.orders
  FOR UPDATE USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));

-- order_items
CREATE POLICY "members_read_order_items" ON public.order_items
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM public.orders
      WHERE restaurant_id IN (SELECT public.get_my_restaurant_ids())
    )
  );

-- service_requests
CREATE POLICY "members_read_service_requests" ON public.service_requests
  FOR SELECT USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));
CREATE POLICY "members_update_service_requests" ON public.service_requests
  FOR UPDATE USING (restaurant_id IN (SELECT public.get_my_restaurant_ids()));

-- daily_metrics: owner read; writes via service role only
CREATE POLICY "owners_read_metrics" ON public.daily_metrics
  FOR SELECT USING (public.is_restaurant_owner(restaurant_id));

-- ─── SEED: Subscription Plans ─────────────────────────────

INSERT INTO public.subscription_plans (name, slug, max_tables, max_menu_items, features, monthly_price_mad, yearly_price_mad)
VALUES
  ('Basic',   'basic',   5,  30,  '["qr_ordering","kitchen_dashboard","waiter_dashboard"]',                                                        199, 1990),
  ('Pro',     'pro',     15, 100, '["qr_ordering","kitchen_dashboard","waiter_dashboard","analytics","ai_images"]',                                  399, 3990),
  ('Premium', 'premium', -1, -1,  '["qr_ordering","kitchen_dashboard","waiter_dashboard","analytics","ai_images","receipt_printing","multi_staff"]', 699, 6990)
ON CONFLICT (slug) DO NOTHING;
