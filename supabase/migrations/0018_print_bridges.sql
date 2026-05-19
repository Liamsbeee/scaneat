-- ============================================================
-- ScanEat — Print Bridge (Windows tray app)
-- ============================================================
-- Adds a per-restaurant print-bridge registration mirroring the
-- push_subscriptions pattern but keyed by an opaque hashed token
-- instead of a Supabase auth user. Bridges authenticate to the
-- /api/print-bridge/* endpoints with a Bearer token; RLS protects
-- owner-facing reads/writes from the dashboard.

-- ─── print_bridges table ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.print_bridges (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id          UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  role                   TEXT NOT NULL DEFAULT 'kitchen'
                         CHECK (role IN ('kitchen', 'counter', 'both')),
  token_hash             TEXT NOT NULL,
  token_prefix           TEXT NOT NULL,
  machine_name           TEXT,
  app_version            TEXT,
  os_version             TEXT,
  status                 TEXT NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending', 'online', 'offline', 'revoked')),
  last_seen_at           TIMESTAMPTZ,
  last_printed_order_id  UUID,
  last_printed_at        TIMESTAMPTZ,
  prints_total           INTEGER NOT NULL DEFAULT 0,
  prints_30d             INTEGER NOT NULL DEFAULT 0,
  settings_json          JSONB NOT NULL DEFAULT '{}'::jsonb,
  recent_logs_json       JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS print_bridges_token_hash_idx
  ON public.print_bridges(token_hash);
CREATE INDEX IF NOT EXISTS print_bridges_restaurant_idx
  ON public.print_bridges(restaurant_id);

-- ─── print_bridge_pairings (short-lived codes) ───────────────

CREATE TABLE IF NOT EXISTS public.print_bridge_pairings (
  code                  TEXT PRIMARY KEY,
  restaurant_id         UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  role                  TEXT NOT NULL DEFAULT 'kitchen'
                        CHECK (role IN ('kitchen', 'counter', 'both')),
  name                  TEXT NOT NULL DEFAULT 'Imprimante',
  created_by            UUID NOT NULL REFERENCES auth.users(id),
  expires_at            TIMESTAMPTZ NOT NULL,
  consumed_at           TIMESTAMPTZ,
  consumed_bridge_id    UUID REFERENCES public.print_bridges(id) ON DELETE SET NULL,
  failed_attempts       INTEGER NOT NULL DEFAULT 0,
  locked                BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS print_bridge_pairings_restaurant_idx
  ON public.print_bridge_pairings(restaurant_id);

-- ─── RLS ──────────────────────────────────────────────────────

ALTER TABLE public.print_bridges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.print_bridge_pairings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS owners_manage_bridges ON public.print_bridges;
CREATE POLICY owners_manage_bridges ON public.print_bridges
  FOR ALL
  USING  (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

DROP POLICY IF EXISTS owners_manage_pairings ON public.print_bridge_pairings;
CREATE POLICY owners_manage_pairings ON public.print_bridge_pairings
  FOR ALL
  USING  (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- ─── RPC: create_print_bridge_pairing ────────────────────────

CREATE OR REPLACE FUNCTION public.create_print_bridge_pairing(
  p_restaurant_id UUID,
  p_role          TEXT DEFAULT 'kitchen',
  p_name          TEXT DEFAULT 'Imprimante'
) RETURNS TEXT
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_code     TEXT;
  v_alphabet TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_uid      UUID;
  v_attempts INTEGER := 0;
BEGIN
  IF NOT public.is_restaurant_owner(p_restaurant_id) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_role NOT IN ('kitchen', 'counter', 'both') THEN
    RAISE EXCEPTION 'invalid role' USING ERRCODE = '22023';
  END IF;

  v_uid := auth.uid();

  LOOP
    v_attempts := v_attempts + 1;
    IF v_attempts > 20 THEN
      RAISE EXCEPTION 'could not allocate pairing code' USING ERRCODE = 'P0001';
    END IF;
    v_code := '';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * 32)::int, 1);
    END LOOP;
    BEGIN
      INSERT INTO public.print_bridge_pairings(code, restaurant_id, role, name, created_by, expires_at)
      VALUES (v_code, p_restaurant_id, p_role, p_name, v_uid, NOW() + INTERVAL '10 minutes');
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      CONTINUE;
    END;
  END LOOP;

  RETURN v_code;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_print_bridge_pairing(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.create_print_bridge_pairing(UUID, TEXT, TEXT) TO authenticated;

-- ─── trigger: updated_at ─────────────────────────────────────

CREATE OR REPLACE FUNCTION public.set_updated_at_print_bridges()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_print_bridges_updated_at ON public.print_bridges;
CREATE TRIGGER trg_print_bridges_updated_at
  BEFORE UPDATE ON public.print_bridges
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_print_bridges();
