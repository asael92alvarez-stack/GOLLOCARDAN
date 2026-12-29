-- Esquema PostgreSQL para Gollo Cardan (Supabase)
-- Ejecuta este script en Supabase → SQL Editor → New query → Run

-- 1. Configuración general del taller
CREATE TABLE IF NOT EXISTS public.workshop_config (
  id TEXT PRIMARY KEY DEFAULT 'main',
  name TEXT NOT NULL DEFAULT 'Gollo Cardan',
  subtitle TEXT NOT NULL DEFAULT 'Soldadura Agrícola · Tornería · Cardanes y Repuestos',
  rif TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  technicians TEXT[] NOT NULL DEFAULT '{}',
  exchange_rate NUMERIC(12, 4) NOT NULL DEFAULT 48.50,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Inventario de repuestos e insumos
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 1 CHECK (min_stock >= 0),
  cost_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  price_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Clientes / fincas
CREATE TABLE IF NOT EXISTS public.clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rif TEXT NOT NULL DEFAULT 'N/A',
  phone TEXT NOT NULL DEFAULT '',
  balance_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  equipment_history TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Cotizaciones
CREATE TABLE IF NOT EXISTS public.quotes (
  id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL DEFAULT '',
  machinery TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  entry_date DATE,
  exchange_rate NUMERIC(12, 4),
  status TEXT NOT NULL CHECK (status IN ('Borrador', 'Pendiente', 'Enviada', 'Aprobada', 'Rechazada')),
  notes TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Órdenes en taller
CREATE TABLE IF NOT EXISTS public.workshop_orders (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL DEFAULT '',
  client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL DEFAULT '',
  machinery TEXT NOT NULL DEFAULT '',
  technician TEXT NOT NULL DEFAULT 'Sin asignar',
  date TEXT NOT NULL,
  entry_date DATE,
  status TEXT NOT NULL CHECK (status IN ('Recibido', 'En Proceso', 'Listo para Despacho')),
  notes TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  deposits JSONB NOT NULL DEFAULT '[]'::jsonb,
  internal_consumption JSONB NOT NULL DEFAULT '[]'::jsonb,
  photo_before TEXT,
  photo_after TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Notas de entrega / despachos y ventas a crédito
CREATE TABLE IF NOT EXISTS public.delivery_notes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  client_name TEXT NOT NULL,
  client_rif TEXT NOT NULL DEFAULT 'N/A',
  client_phone TEXT NOT NULL DEFAULT '',
  machinery TEXT NOT NULL DEFAULT '',
  technician TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  entry_date DATE,
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('USD Efectivo', 'Bs Efectivo', 'Pago Móvil', 'Transferencia', 'Crédito')
  ),
  exchange_rate NUMERIC(12, 4) NOT NULL,
  total_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_previously_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_at_dispatch_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_bs NUMERIC(14, 2) NOT NULL DEFAULT 0,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Cierres / arqueos de caja (archivo histórico no destructivo)
CREATE TABLE IF NOT EXISTS public.cash_closures (
  id TEXT PRIMARY KEY,
  closed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  exchange_rate NUMERIC(12, 4) NOT NULL DEFAULT 0,
  total_in_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_out_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  movements_count INTEGER NOT NULL DEFAULT 0,
  expenses_count INTEGER NOT NULL DEFAULT 0,
  breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT ''
);

-- 8. Movimientos de ingresos de caja (incluye abonos con fecha personalizada)
CREATE TABLE IF NOT EXISTS public.cash_movements (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  entry_date DATE,
  time TEXT NOT NULL,
  concept TEXT NOT NULL,
  method TEXT NOT NULL CHECK (
    method IN ('USD Efectivo', 'Bs Efectivo', 'Pago Móvil', 'Transferencia')
  ),
  amount_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  reference_id TEXT,
  exchange_rate NUMERIC(12, 4),
  closure_id TEXT REFERENCES public.cash_closures(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Gastos / egresos de caja
CREATE TABLE IF NOT EXISTS public.cash_expenses (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  entry_date DATE,
  time TEXT NOT NULL,
  concept TEXT NOT NULL,
  category TEXT NOT NULL,
  method TEXT NOT NULL CHECK (
    method IN ('USD Efectivo', 'Bs Efectivo', 'Pago Móvil', 'Transferencia')
  ),
  amount_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  exchange_rate NUMERIC(12, 4),
  closure_id TEXT REFERENCES public.cash_closures(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_quotes_client_id ON public.quotes(client_id);
CREATE INDEX IF NOT EXISTS idx_quotes_entry_date ON public.quotes(entry_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.workshop_orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_entry_date ON public.workshop_orders(entry_date);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_client_id ON public.delivery_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_notes_entry_date ON public.delivery_notes(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_movements_date ON public.cash_movements(date);
CREATE INDEX IF NOT EXISTS idx_cash_movements_entry_date ON public.cash_movements(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_movements_closure_id ON public.cash_movements(closure_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_client_id ON public.cash_movements(client_id);
CREATE INDEX IF NOT EXISTS idx_cash_expenses_date ON public.cash_expenses(date);
CREATE INDEX IF NOT EXISTS idx_cash_expenses_entry_date ON public.cash_expenses(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_expenses_closure_id ON public.cash_expenses(closure_id);
CREATE INDEX IF NOT EXISTS idx_cash_closures_closed_at ON public.cash_closures(closed_at DESC);

-- Activar seguridad por fila (RLS)
ALTER TABLE public.workshop_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_expenses ENABLE ROW LEVEL SECURITY;

-- Políticas para usuarios autenticados con Supabase Auth
DROP POLICY IF EXISTS "authenticated_all_config" ON public.workshop_config;
DROP POLICY IF EXISTS "authenticated_all_inventory" ON public.inventory_items;
DROP POLICY IF EXISTS "authenticated_all_clients" ON public.clients;
DROP POLICY IF EXISTS "authenticated_all_quotes" ON public.quotes;
DROP POLICY IF EXISTS "authenticated_all_orders" ON public.workshop_orders;
DROP POLICY IF EXISTS "authenticated_all_notes" ON public.delivery_notes;
DROP POLICY IF EXISTS "authenticated_all_cash_closures" ON public.cash_closures;
DROP POLICY IF EXISTS "authenticated_all_cash_in" ON public.cash_movements;
DROP POLICY IF EXISTS "authenticated_all_cash_out" ON public.cash_expenses;

CREATE POLICY "authenticated_all_config" ON public.workshop_config FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_inventory" ON public.inventory_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_clients" ON public.clients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_quotes" ON public.quotes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_orders" ON public.workshop_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_notes" ON public.delivery_notes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_cash_closures" ON public.cash_closures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_cash_in" ON public.cash_movements FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_cash_out" ON public.cash_expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- IMPORTANTE: Después de crear las tablas, ejecuta también:
-- supabase/migrations/20261228_phase1_integrity.sql
-- para instalar las secuencias (COT/OT/NE/CIE) y las funciones RPC transaccionales.
