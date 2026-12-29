-- =============================================================================
-- GOLLO CARDAN — MIGRACIÓN FASE 2: RBAC, Auditoría Inmutable, Storage y Realtime
-- Ejecutar DESPUÉS de: supabase/migrations/20261228_phase1_integrity.sql
-- Script idempotente y no destructivo: puede re-ejecutarse de forma segura.
-- =============================================================================

-- 1. TABLA DE ROLES DE USUARIO (RBAC)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'taller' CHECK (role IN ('admin', 'caja', 'taller')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Asegurar que el dueño y usuarios ya existentes queden como 'admin' (no bloqueo)
INSERT INTO public.user_roles (user_id, email, role)
SELECT u.id, COALESCE(u.email, ''), 'admin'
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

-- Sincronizar email si estaba vacío
UPDATE public.user_roles ur
SET email = COALESCE(u.email, ur.email)
FROM auth.users u
WHERE ur.user_id = u.id AND (ur.email = '' OR ur.email IS NULL);

-- Función helper para consultar el rol del usuario autenticado
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT ur.role FROM public.user_roles ur WHERE ur.user_id = auth.uid()),
    'taller'
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

-- Trigger para registrar automáticamente nuevos usuarios creados en Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM public.user_roles) THEN
    v_role := 'taller';
  ELSE
    v_role := 'admin';
  END IF;

  INSERT INTO public.user_roles (user_id, email, role)
  VALUES (NEW.id, COALESCE(NEW.email, ''), v_role)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_role ON auth.users;
CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user_role();

-- 2. TABLA DE AUDITORÍA INMUTABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  actor_role TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON public.audit_logs (entity_type, entity_id);

-- RPC para registrar eventos de auditoría sin permitir suplantar el actor
CREATE OR REPLACE FUNCTION public.rpc_log_audit(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT DEFAULT '',
  p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_id BIGINT;
  v_email TEXT;
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para registrar auditoría';
  END IF;

  v_email := COALESCE(auth.jwt() ->> 'email', '');
  v_role := public.current_user_role();

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    actor_role,
    action,
    entity_type,
    entity_id,
    details
  )
  VALUES (
    auth.uid(),
    v_email,
    v_role,
    LEFT(COALESCE(p_action, 'EVENTO'), 120),
    LEFT(COALESCE(p_entity_type, 'general'), 60),
    LEFT(COALESCE(p_entity_id, ''), 120),
    COALESCE(p_details, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_log_audit(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_log_audit(TEXT, TEXT, TEXT, JSONB) TO authenticated;

-- 3. RLS POR ROL (admin / caja / taller)
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- user_roles: cada usuario lee su propio rol; admin gestiona todos
DROP POLICY IF EXISTS "user_roles_select" ON public.user_roles;
CREATE POLICY "user_roles_select" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "user_roles_admin_insert" ON public.user_roles;
CREATE POLICY "user_roles_admin_insert" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "user_roles_admin_update" ON public.user_roles;
CREATE POLICY "user_roles_admin_update" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "user_roles_admin_delete" ON public.user_roles;
CREATE POLICY "user_roles_admin_delete" ON public.user_roles
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- audit_logs: solo admin lee; cualquier autenticado inserta; SIN update/delete (inmutable)
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "audit_logs_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- workshop_config: todos leen; solo admin modifica
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.workshop_config;
DROP POLICY IF EXISTS "authenticated_all_config" ON public.workshop_config;
DROP POLICY IF EXISTS "workshop_config_select" ON public.workshop_config;
DROP POLICY IF EXISTS "workshop_config_admin_write" ON public.workshop_config;

CREATE POLICY "workshop_config_select" ON public.workshop_config
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "workshop_config_admin_write" ON public.workshop_config
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- inventory_items: todos leen/actualizan stock; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.inventory_items;
DROP POLICY IF EXISTS "authenticated_all_inventory" ON public.inventory_items;
DROP POLICY IF EXISTS "inventory_items_select" ON public.inventory_items;
DROP POLICY IF EXISTS "inventory_items_insert" ON public.inventory_items;
DROP POLICY IF EXISTS "inventory_items_update" ON public.inventory_items;
DROP POLICY IF EXISTS "inventory_items_delete" ON public.inventory_items;

CREATE POLICY "inventory_items_select" ON public.inventory_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "inventory_items_insert" ON public.inventory_items
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "inventory_items_update" ON public.inventory_items
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja', 'taller'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja', 'taller'));

CREATE POLICY "inventory_items_delete" ON public.inventory_items
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- clients: todos leen; admin/caja crean y editan; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.clients;
DROP POLICY IF EXISTS "authenticated_all_clients" ON public.clients;
DROP POLICY IF EXISTS "clients_select" ON public.clients;
DROP POLICY IF EXISTS "clients_insert" ON public.clients;
DROP POLICY IF EXISTS "clients_update" ON public.clients;
DROP POLICY IF EXISTS "clients_delete" ON public.clients;

CREATE POLICY "clients_select" ON public.clients
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "clients_insert" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "clients_update" ON public.clients
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "clients_delete" ON public.clients
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- quotes: todos leen; admin/caja crean y editan; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.quotes;
DROP POLICY IF EXISTS "authenticated_all_quotes" ON public.quotes;
DROP POLICY IF EXISTS "quotes_select" ON public.quotes;
DROP POLICY IF EXISTS "quotes_insert" ON public.quotes;
DROP POLICY IF EXISTS "quotes_update" ON public.quotes;
DROP POLICY IF EXISTS "quotes_delete" ON public.quotes;

CREATE POLICY "quotes_select" ON public.quotes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "quotes_insert" ON public.quotes
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "quotes_update" ON public.quotes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "quotes_delete" ON public.quotes
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- workshop_orders: todos leen y actualizan (taller sube fotos, notas, estado); admin/caja crean/despachan
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.workshop_orders;
DROP POLICY IF EXISTS "authenticated_all_orders" ON public.workshop_orders;
DROP POLICY IF EXISTS "workshop_orders_select" ON public.workshop_orders;
DROP POLICY IF EXISTS "workshop_orders_insert" ON public.workshop_orders;
DROP POLICY IF EXISTS "workshop_orders_update" ON public.workshop_orders;
DROP POLICY IF EXISTS "workshop_orders_delete" ON public.workshop_orders;

CREATE POLICY "workshop_orders_select" ON public.workshop_orders
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "workshop_orders_insert" ON public.workshop_orders
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "workshop_orders_update" ON public.workshop_orders
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja', 'taller'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja', 'taller'));

CREATE POLICY "workshop_orders_delete" ON public.workshop_orders
  FOR DELETE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'));

-- delivery_notes: todos leen; admin/caja emiten; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.delivery_notes;
DROP POLICY IF EXISTS "authenticated_all_notes" ON public.delivery_notes;
DROP POLICY IF EXISTS "delivery_notes_select" ON public.delivery_notes;
DROP POLICY IF EXISTS "delivery_notes_insert" ON public.delivery_notes;
DROP POLICY IF EXISTS "delivery_notes_update" ON public.delivery_notes;
DROP POLICY IF EXISTS "delivery_notes_delete" ON public.delivery_notes;

CREATE POLICY "delivery_notes_select" ON public.delivery_notes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "delivery_notes_insert" ON public.delivery_notes
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "delivery_notes_update" ON public.delivery_notes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "delivery_notes_delete" ON public.delivery_notes
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- cash_movements: admin y caja operan; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.cash_movements;
DROP POLICY IF EXISTS "authenticated_all_cash_in" ON public.cash_movements;
DROP POLICY IF EXISTS "cash_movements_select" ON public.cash_movements;
DROP POLICY IF EXISTS "cash_movements_insert" ON public.cash_movements;
DROP POLICY IF EXISTS "cash_movements_update" ON public.cash_movements;
DROP POLICY IF EXISTS "cash_movements_delete" ON public.cash_movements;

CREATE POLICY "cash_movements_select" ON public.cash_movements
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_movements_insert" ON public.cash_movements
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_movements_update" ON public.cash_movements
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_movements_delete" ON public.cash_movements
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- cash_expenses: admin y caja operan; solo admin elimina
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.cash_expenses;
DROP POLICY IF EXISTS "authenticated_all_cash_out" ON public.cash_expenses;
DROP POLICY IF EXISTS "cash_expenses_select" ON public.cash_expenses;
DROP POLICY IF EXISTS "cash_expenses_insert" ON public.cash_expenses;
DROP POLICY IF EXISTS "cash_expenses_update" ON public.cash_expenses;
DROP POLICY IF EXISTS "cash_expenses_delete" ON public.cash_expenses;

CREATE POLICY "cash_expenses_select" ON public.cash_expenses
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_expenses_insert" ON public.cash_expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_expenses_update" ON public.cash_expenses
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'caja'))
  WITH CHECK (public.current_user_role() IN ('admin', 'caja'));

CREATE POLICY "cash_expenses_delete" ON public.cash_expenses
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- cash_closures (Fase 1): solo si la tabla existe
DO $$
BEGIN
  IF to_regclass('public.cash_closures') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated full access" ON public.cash_closures';
    EXECUTE 'DROP POLICY IF EXISTS "authenticated_all_cash_closures" ON public.cash_closures';
    EXECUTE 'DROP POLICY IF EXISTS "cash_closures_select" ON public.cash_closures';
    EXECUTE 'DROP POLICY IF EXISTS "cash_closures_insert" ON public.cash_closures';
    EXECUTE 'DROP POLICY IF EXISTS "cash_closures_delete" ON public.cash_closures';

    EXECUTE $p$
      CREATE POLICY "cash_closures_select" ON public.cash_closures
        FOR SELECT TO authenticated
        USING (public.current_user_role() IN ('admin', 'caja'))
    $p$;

    EXECUTE $p$
      CREATE POLICY "cash_closures_insert" ON public.cash_closures
        FOR INSERT TO authenticated
        WITH CHECK (public.current_user_role() IN ('admin', 'caja'))
    $p$;

    EXECUTE $p$
      CREATE POLICY "cash_closures_delete" ON public.cash_closures
        FOR DELETE TO authenticated
        USING (public.current_user_role() = 'admin')
    $p$;
  END IF;
END $$;

-- 4. SUPABASE STORAGE: BUCKET 'order-photos' (antes/después de órdenes)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'order-photos',
  'order-photos',
  true,
  5242880, -- 5 MB máx por foto
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "order_photos_public_read" ON storage.objects;
CREATE POLICY "order_photos_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'order-photos');

DROP POLICY IF EXISTS "order_photos_auth_insert" ON storage.objects;
CREATE POLICY "order_photos_auth_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'order-photos');

DROP POLICY IF EXISTS "order_photos_auth_update" ON storage.objects;
CREATE POLICY "order_photos_auth_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'order-photos')
  WITH CHECK (bucket_id = 'order-photos');

DROP POLICY IF EXISTS "order_photos_auth_delete" ON storage.objects;
CREATE POLICY "order_photos_auth_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'order-photos' AND public.current_user_role() IN ('admin', 'caja', 'taller'));

-- 5. SUPABASE REALTIME (sincronización automática multi-dispositivo)
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'workshop_config',
    'inventory_items',
    'clients',
    'quotes',
    'workshop_orders',
    'delivery_notes',
    'cash_movements',
    'cash_expenses',
    'cash_closures'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_table) IS NOT NULL THEN
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END;
    END IF;
  END LOOP;
END $$;
