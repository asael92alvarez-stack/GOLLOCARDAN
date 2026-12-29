-- Migración Fase 1 — Integridad Financiera, Cierres No Destructivos,
-- Fechas DATE reales, Secuencias Atómicas y RPCs Transaccionales (PostgreSQL / Supabase)
-- Script idempotente: seguro para ejecutar sobre una base existente con o sin datos.
-- Ejecútalo en: Supabase → SQL Editor → New query → Run

-- 1. Helper seguro para convertir texto DD/MM/YYYY a DATE (ignora horas tras coma)
CREATE OR REPLACE FUNCTION public.parse_display_date(p_text TEXT)
RETURNS DATE
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_clean TEXT;
  v_parts TEXT[];
BEGIN
  IF p_text IS NULL OR btrim(p_text) = '' THEN
    RETURN NULL;
  END IF;
  v_clean := btrim(split_part(p_text, ',', 1));
  -- ISO YYYY-MM-DD
  IF v_clean ~ '^\d{4}-\d{2}-\d{2}$' THEN
    RETURN v_clean::DATE;
  END IF;
  -- DD/MM/YYYY
  IF v_clean ~ '^\d{2}/\d{2}/\d{4}$' THEN
    v_parts := string_to_array(v_clean, '/');
    RETURN make_date(v_parts[3]::INT, v_parts[2]::INT, v_parts[1]::INT);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- 2. Tabla de cierres / arqueos de caja (reemplaza el borrado destructivo)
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

ALTER TABLE public.cash_closures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "authenticated_all_cash_closures" ON public.cash_closures;
CREATE POLICY "authenticated_all_cash_closures"
  ON public.cash_closures
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- 3. Columnas de trazabilidad, fechas DATE reales y tasa congelada (sin borrar datos)
ALTER TABLE public.cash_movements
  ADD COLUMN IF NOT EXISTS closure_id TEXT REFERENCES public.cash_closures(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entry_date DATE,
  ADD COLUMN IF NOT EXISTS client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference_id TEXT,
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(12, 4);

ALTER TABLE public.cash_expenses
  ADD COLUMN IF NOT EXISTS closure_id TEXT REFERENCES public.cash_closures(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entry_date DATE,
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(12, 4);

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS entry_date DATE,
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(12, 4);

ALTER TABLE public.workshop_orders
  ADD COLUMN IF NOT EXISTS entry_date DATE;

ALTER TABLE public.delivery_notes
  ADD COLUMN IF NOT EXISTS entry_date DATE;

-- Backfill seguro de entry_date para registros previos
UPDATE public.cash_movements
  SET entry_date = public.parse_display_date(date)
  WHERE entry_date IS NULL;

UPDATE public.cash_expenses
  SET entry_date = public.parse_display_date(date)
  WHERE entry_date IS NULL;

UPDATE public.quotes
  SET entry_date = public.parse_display_date(date)
  WHERE entry_date IS NULL;

UPDATE public.workshop_orders
  SET entry_date = public.parse_display_date(date)
  WHERE entry_date IS NULL;

UPDATE public.delivery_notes
  SET entry_date = public.parse_display_date(date)
  WHERE entry_date IS NULL;

-- Índices para consultas rápidas de caja abierta, cierres e historial por cliente
CREATE INDEX IF NOT EXISTS idx_cash_movements_closure_id ON public.cash_movements(closure_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_client_id ON public.cash_movements(client_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_entry_date ON public.cash_movements(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_expenses_closure_id ON public.cash_expenses(closure_id);
CREATE INDEX IF NOT EXISTS idx_cash_expenses_entry_date ON public.cash_expenses(entry_date);
CREATE INDEX IF NOT EXISTS idx_quotes_entry_date ON public.quotes(entry_date);
CREATE INDEX IF NOT EXISTS idx_orders_entry_date ON public.workshop_orders(entry_date);
CREATE INDEX IF NOT EXISTS idx_notes_entry_date ON public.delivery_notes(entry_date);
CREATE INDEX IF NOT EXISTS idx_cash_closures_closed_at ON public.cash_closures(closed_at DESC);

-- 4. Secuencias en PostgreSQL para evitar IDs duplicados entre dispositivos
CREATE SEQUENCE IF NOT EXISTS public.seq_quote_id START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_order_id START WITH 101;
CREATE SEQUENCE IF NOT EXISTS public.seq_note_id START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_closure_id START WITH 1;

-- Sincroniza cada secuencia con el máximo existente (idempotente)
DO $$
DECLARE
  v_max INT;
BEGIN
  SELECT COALESCE(MAX((substring(id FROM '^COT-(\d+)$'))::INT), 0) INTO v_max FROM public.quotes;
  PERFORM setval('public.seq_quote_id', GREATEST(v_max, 0) + 1, false);

  SELECT GREATEST(
    COALESCE((SELECT MAX((substring(id FROM '^OT-(\d+)$'))::INT) FROM public.workshop_orders), 100),
    COALESCE((SELECT MAX((substring(order_id FROM '^OT-(\d+)$'))::INT) FROM public.delivery_notes), 100)
  ) INTO v_max;
  PERFORM setval('public.seq_order_id', GREATEST(v_max, 100) + 1, false);

  SELECT COALESCE(MAX((substring(id FROM '^NE-(\d+)$'))::INT), 0) INTO v_max FROM public.delivery_notes;
  PERFORM setval('public.seq_note_id', GREATEST(v_max, 0) + 1, false);

  SELECT COALESCE(MAX((substring(id FROM '^CIE-(\d+)$'))::INT), 0) INTO v_max FROM public.cash_closures;
  PERFORM setval('public.seq_closure_id', GREATEST(v_max, 0) + 1, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.next_doc_id(p_prefix TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  CASE upper(p_prefix)
    WHEN 'COT' THEN
      RETURN 'COT-' || lpad(nextval('public.seq_quote_id')::TEXT, 3, '0');
    WHEN 'OT' THEN
      RETURN 'OT-' || lpad(nextval('public.seq_order_id')::TEXT, 3, '0');
    WHEN 'NE' THEN
      RETURN 'NE-' || lpad(nextval('public.seq_note_id')::TEXT, 4, '0');
    WHEN 'CIE' THEN
      RETURN 'CIE-' || lpad(nextval('public.seq_closure_id')::TEXT, 4, '0');
    ELSE
      RAISE EXCEPTION 'Prefijo de documento no soportado: %', p_prefix;
  END CASE;
END;
$$;

-- 5. RPC: Cerrar jornada de caja SIN borrar movimientos ni gastos
CREATE OR REPLACE FUNCTION public.rpc_close_cash_day(
  p_exchange_rate NUMERIC,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_closure_id TEXT;
  v_total_in NUMERIC(12, 2);
  v_total_out NUMERIC(12, 2);
  v_mov_count INT;
  v_exp_count INT;
  v_breakdown JSONB;
  v_row public.cash_closures%ROWTYPE;
BEGIN
  SELECT COALESCE(SUM(amount_usd), 0), COUNT(*)
    INTO v_total_in, v_mov_count
    FROM public.cash_movements
    WHERE closure_id IS NULL;

  SELECT COALESCE(SUM(amount_usd), 0), COUNT(*)
    INTO v_total_out, v_exp_count
    FROM public.cash_expenses
    WHERE closure_id IS NULL;

  IF v_mov_count = 0 AND v_exp_count = 0 THEN
    RAISE EXCEPTION 'No hay movimientos abiertos para cerrar.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    INTO v_breakdown
    FROM (
      SELECT
        m.method,
        COALESCE(SUM(m.in_usd), 0)::NUMERIC(12,2) AS "inUsd",
        COALESCE(SUM(m.out_usd), 0)::NUMERIC(12,2) AS "outUsd",
        (COALESCE(SUM(m.in_usd), 0) - COALESCE(SUM(m.out_usd), 0))::NUMERIC(12,2) AS "netUsd"
      FROM (
        SELECT method, amount_usd AS in_usd, 0::NUMERIC AS out_usd
          FROM public.cash_movements WHERE closure_id IS NULL
        UNION ALL
        SELECT method, 0::NUMERIC AS in_usd, amount_usd AS out_usd
          FROM public.cash_expenses WHERE closure_id IS NULL
      ) m
      GROUP BY m.method
      ORDER BY m.method
    ) t;

  v_closure_id := public.next_doc_id('CIE');

  INSERT INTO public.cash_closures (
    id, closed_by, exchange_rate, total_in_usd, total_out_usd,
    net_usd, movements_count, expenses_count, breakdown, notes
  ) VALUES (
    v_closure_id,
    auth.uid(),
    COALESCE(p_exchange_rate, 0),
    v_total_in,
    v_total_out,
    v_total_in - v_total_out,
    v_mov_count,
    v_exp_count,
    v_breakdown,
    COALESCE(p_notes, '')
  )
  RETURNING * INTO v_row;

  UPDATE public.cash_movements
    SET closure_id = v_closure_id
    WHERE closure_id IS NULL;

  UPDATE public.cash_expenses
    SET closure_id = v_closure_id
    WHERE closure_id IS NULL;

  RETURN to_jsonb(v_row);
END;
$$;

-- 6. RPC atómica: Venta rápida de mostrador (POS)
CREATE OR REPLACE FUNCTION public.rpc_confirm_pos_sale(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_note_id TEXT;
  v_client_id TEXT := NULLIF(btrim(COALESCE(p_payload->>'client_id', '')), '');
  v_is_mostrador BOOLEAN := (v_client_id IS NULL OR v_client_id = 'mostrador');
  v_payment_method TEXT := p_payload->>'payment_method';
  v_exchange_rate NUMERIC(12, 4) := COALESCE((p_payload->>'exchange_rate')::NUMERIC, 0);
  v_total_usd NUMERIC(12, 2) := COALESCE((p_payload->>'total_usd')::NUMERIC, 0);
  v_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'entry_date'), CURRENT_DATE);
  v_date_display TEXT := p_payload->>'date_display';
  v_time_str TEXT := p_payload->>'time_str';
  v_items JSONB := COALESCE(p_payload->'items', '[]'::jsonb);
  v_item JSONB;
  v_inv_id TEXT;
  v_qty INT;
  v_client_row public.clients%ROWTYPE;
  v_updated_client JSONB := NULL;
  v_movement JSONB := NULL;
  v_mov_id TEXT;
  v_note_row public.delivery_notes%ROWTYPE;
  v_inv_rows JSONB := '[]'::jsonb;
BEGIN
  v_note_id := public.next_doc_id('NE');

  -- Descontar inventario atómicamente
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_items)
  LOOP
    v_inv_id := NULLIF(v_item->>'inventoryId', '');
    v_qty := GREATEST(0, COALESCE((v_item->>'qty')::INT, 0));
    IF v_inv_id IS NOT NULL AND v_qty > 0 THEN
      UPDATE public.inventory_items
        SET stock = GREATEST(0, stock - v_qty)
        WHERE id = v_inv_id;
    END IF;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(i)), '[]'::jsonb)
    INTO v_inv_rows
    FROM public.inventory_items i
    WHERE i.id IN (
      SELECT DISTINCT value->>'inventoryId'
      FROM jsonb_array_elements(v_items)
      WHERE NULLIF(value->>'inventoryId', '') IS NOT NULL
    );

  IF NOT v_is_mostrador THEN
    SELECT * INTO v_client_row FROM public.clients WHERE id = v_client_id FOR UPDATE;
  END IF;

  INSERT INTO public.delivery_notes (
    id, order_id, client_id, client_name, client_rif, client_phone,
    machinery, technician, date, entry_date, payment_method, exchange_rate,
    total_usd, paid_previously_usd, paid_at_dispatch_usd, total_bs, items
  ) VALUES (
    v_note_id,
    'MOSTRADOR',
    COALESCE(v_client_row.id, 'mostrador'),
    COALESCE(v_client_row.name, 'Cliente de Mostrador'),
    COALESCE(v_client_row.rif, 'CONTADO'),
    COALESCE(v_client_row.phone, ''),
    'Venta Directa de Repuestos',
    'Mostrador / Almacén',
    v_date_display || ', ' || v_time_str,
    v_entry_date,
    v_payment_method,
    v_exchange_rate,
    v_total_usd,
    0,
    CASE WHEN v_payment_method = 'Crédito' THEN 0 ELSE v_total_usd END,
    v_total_usd * v_exchange_rate,
    v_items
  )
  RETURNING * INTO v_note_row;

  IF v_payment_method = 'Crédito' AND v_client_row.id IS NOT NULL THEN
    UPDATE public.clients
      SET balance_usd = ROUND((balance_usd + v_total_usd)::NUMERIC, 2)
      WHERE id = v_client_row.id
      RETURNING to_jsonb(clients.*) INTO v_updated_client;
  ELSIF v_payment_method <> 'Crédito' AND v_total_usd > 0 THEN
    v_mov_id := 'mov-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
    INSERT INTO public.cash_movements (
      id, date, entry_date, time, concept, method, amount_usd,
      client_id, reference_id, exchange_rate
    ) VALUES (
      v_mov_id,
      v_date_display,
      v_entry_date,
      v_time_str,
      'Venta Mostrador ' || v_note_id || ' (' || v_note_row.client_name || ')',
      v_payment_method,
      v_total_usd,
      CASE WHEN v_is_mostrador THEN NULL ELSE v_client_row.id END,
      v_note_id,
      v_exchange_rate
    )
    RETURNING to_jsonb(cash_movements.*) INTO v_movement;
  END IF;

  RETURN jsonb_build_object(
    'note', to_jsonb(v_note_row),
    'client', v_updated_client,
    'movement', v_movement,
    'inventory', v_inv_rows
  );
END;
$$;

-- 7. RPC atómica: Aprobar cotización → crear orden OT + anticipo
CREATE OR REPLACE FUNCTION public.rpc_approve_quote(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_quote_id TEXT := p_payload->>'quote_id';
  v_order_id TEXT;
  v_quote_row public.quotes%ROWTYPE;
  v_order_row public.workshop_orders%ROWTYPE;
  v_client_row public.clients%ROWTYPE;
  v_updated_client JSONB := NULL;
  v_movement JSONB := NULL;
  v_technician TEXT := COALESCE(NULLIF(btrim(p_payload->>'technician'), ''), 'Sin asignar');
  v_deposit_usd NUMERIC(12, 2) := GREATEST(0, COALESCE((p_payload->>'deposit_usd')::NUMERIC, 0));
  v_method TEXT := COALESCE(NULLIF(p_payload->>'method', ''), 'USD Efectivo');
  v_exchange_rate NUMERIC(12, 4) := COALESCE((p_payload->>'exchange_rate')::NUMERIC, 0);
  v_order_date_display TEXT := p_payload->>'order_date_display';
  v_order_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'order_entry_date'), CURRENT_DATE);
  v_deposit_date_display TEXT := p_payload->>'deposit_date_display';
  v_deposit_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'deposit_entry_date'), CURRENT_DATE);
  v_time_str TEXT := p_payload->>'time_str';
  v_deposits JSONB := '[]'::jsonb;
  v_mov_id TEXT;
BEGIN
  SELECT * INTO v_quote_row FROM public.quotes WHERE id = v_quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cotización % no encontrada.', v_quote_id;
  END IF;

  v_order_id := public.next_doc_id('OT');

  IF v_deposit_usd > 0 THEN
    v_deposits := jsonb_build_array(
      jsonb_build_object(
        'id', 'dep-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT,
        'date', v_deposit_date_display,
        'amountUsd', v_deposit_usd,
        'method', v_method
      )
    );
  END IF;

  UPDATE public.quotes
    SET status = 'Aprobada'
    WHERE id = v_quote_id
    RETURNING * INTO v_quote_row;

  INSERT INTO public.workshop_orders (
    id, quote_id, client_id, client_name, client_phone, machinery,
    technician, date, entry_date, status, notes, items, deposits,
    internal_consumption, photo_before, photo_after
  ) VALUES (
    v_order_id,
    v_quote_row.id,
    v_quote_row.client_id,
    v_quote_row.client_name,
    v_quote_row.client_phone,
    v_quote_row.machinery,
    v_technician,
    v_order_date_display,
    v_order_entry_date,
    'Recibido',
    v_quote_row.notes,
    v_quote_row.items,
    v_deposits,
    '[]'::jsonb,
    NULL,
    NULL
  )
  RETURNING * INTO v_order_row;

  IF v_quote_row.client_id IS NOT NULL AND COALESCE(btrim(v_quote_row.machinery), '') <> '' THEN
    SELECT * INTO v_client_row FROM public.clients WHERE id = v_quote_row.client_id FOR UPDATE;
    IF FOUND AND NOT (v_quote_row.machinery = ANY(v_client_row.equipment_history)) THEN
      UPDATE public.clients
        SET equipment_history = array_append(equipment_history, v_quote_row.machinery)
        WHERE id = v_client_row.id
        RETURNING to_jsonb(clients.*) INTO v_updated_client;
    END IF;
  END IF;

  IF v_deposit_usd > 0 THEN
    v_mov_id := 'mov-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
    INSERT INTO public.cash_movements (
      id, date, entry_date, time, concept, method, amount_usd,
      client_id, reference_id, exchange_rate
    ) VALUES (
      v_mov_id,
      v_deposit_date_display,
      v_deposit_entry_date,
      v_time_str,
      'Anticipo ' || v_order_id || ' (' || v_quote_row.client_name || ')',
      v_method,
      v_deposit_usd,
      v_quote_row.client_id,
      v_order_id,
      v_exchange_rate
    )
    RETURNING to_jsonb(cash_movements.*) INTO v_movement;
  END IF;

  RETURN jsonb_build_object(
    'quote', to_jsonb(v_quote_row),
    'order', to_jsonb(v_order_row),
    'client', v_updated_client,
    'movement', v_movement
  );
END;
$$;

-- 8. RPC atómica: Despachar orden OT → nota NE + inventario + saldo/caja
CREATE OR REPLACE FUNCTION public.rpc_confirm_dispatch(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_order_id TEXT := p_payload->>'order_id';
  v_order_row public.workshop_orders%ROWTYPE;
  v_client_row public.clients%ROWTYPE;
  v_note_id TEXT;
  v_note_row public.delivery_notes%ROWTYPE;
  v_payment_method TEXT := p_payload->>'payment_method';
  v_exchange_rate NUMERIC(12, 4) := COALESCE((p_payload->>'exchange_rate')::NUMERIC, 0);
  v_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'entry_date'), CURRENT_DATE);
  v_date_display TEXT := p_payload->>'date_display';
  v_time_str TEXT := p_payload->>'time_str';
  v_total_usd NUMERIC(12, 2);
  v_paid_prev NUMERIC(12, 2);
  v_remaining NUMERIC(12, 2);
  v_item JSONB;
  v_inv_id TEXT;
  v_qty INT;
  v_inv_rows JSONB := '[]'::jsonb;
  v_updated_client JSONB := NULL;
  v_movement JSONB := NULL;
  v_mov_id TEXT;
BEGIN
  SELECT * INTO v_order_row FROM public.workshop_orders WHERE id = v_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orden % no encontrada (pudo haber sido despachada antes).', v_order_id;
  END IF;

  SELECT COALESCE(SUM(COALESCE((it->>'qty')::NUMERIC, 0) * COALESCE((it->>'unitPriceUsd')::NUMERIC, 0)), 0)
    INTO v_total_usd
    FROM jsonb_array_elements(v_order_row.items) AS it;

  SELECT COALESCE(SUM(COALESCE((d->>'amountUsd')::NUMERIC, 0)), 0)
    INTO v_paid_prev
    FROM jsonb_array_elements(v_order_row.deposits) AS d;

  v_remaining := GREATEST(0, v_total_usd - v_paid_prev);

  -- Descontar repuestos facturados en la orden
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_order_row.items)
  LOOP
    IF (v_item->>'type') = 'part' THEN
      v_inv_id := NULLIF(v_item->>'inventoryId', '');
      v_qty := GREATEST(0, COALESCE((v_item->>'qty')::INT, 0));
      IF v_inv_id IS NOT NULL AND v_qty > 0 THEN
        UPDATE public.inventory_items
          SET stock = GREATEST(0, stock - v_qty)
          WHERE id = v_inv_id;
      END IF;
    END IF;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(i)), '[]'::jsonb)
    INTO v_inv_rows
    FROM public.inventory_items i
    WHERE i.id IN (
      SELECT DISTINCT value->>'inventoryId'
      FROM jsonb_array_elements(v_order_row.items)
      WHERE (value->>'type') = 'part' AND NULLIF(value->>'inventoryId', '') IS NOT NULL
    );

  IF v_order_row.client_id IS NOT NULL THEN
    SELECT * INTO v_client_row FROM public.clients WHERE id = v_order_row.client_id FOR UPDATE;
  END IF;

  v_note_id := public.next_doc_id('NE');

  INSERT INTO public.delivery_notes (
    id, order_id, client_id, client_name, client_rif, client_phone,
    machinery, technician, date, entry_date, payment_method, exchange_rate,
    total_usd, paid_previously_usd, paid_at_dispatch_usd, total_bs, items
  ) VALUES (
    v_note_id,
    v_order_row.id,
    COALESCE(v_order_row.client_id, ''),
    v_order_row.client_name,
    COALESCE(v_client_row.rif, 'N/A'),
    v_order_row.client_phone,
    v_order_row.machinery,
    COALESCE(NULLIF(v_order_row.technician, ''), 'Sin asignar'),
    v_date_display || ', ' || v_time_str,
    v_entry_date,
    v_payment_method,
    v_exchange_rate,
    v_total_usd,
    v_paid_prev,
    CASE WHEN v_payment_method = 'Crédito' THEN 0 ELSE v_remaining END,
    v_total_usd * v_exchange_rate,
    v_order_row.items
  )
  RETURNING * INTO v_note_row;

  DELETE FROM public.workshop_orders WHERE id = v_order_id;

  IF v_payment_method = 'Crédito' AND v_remaining > 0 AND v_client_row.id IS NOT NULL THEN
    UPDATE public.clients
      SET balance_usd = ROUND((balance_usd + v_remaining)::NUMERIC, 2)
      WHERE id = v_client_row.id
      RETURNING to_jsonb(clients.*) INTO v_updated_client;
  ELSIF v_payment_method <> 'Crédito' AND v_remaining > 0 THEN
    v_mov_id := 'mov-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
    INSERT INTO public.cash_movements (
      id, date, entry_date, time, concept, method, amount_usd,
      client_id, reference_id, exchange_rate
    ) VALUES (
      v_mov_id,
      v_date_display,
      v_entry_date,
      v_time_str,
      'Despacho ' || v_note_id || ' (' || v_order_row.client_name || ')',
      v_payment_method,
      v_remaining,
      v_order_row.client_id,
      v_note_id,
      v_exchange_rate
    )
    RETURNING to_jsonb(cash_movements.*) INTO v_movement;
  END IF;

  RETURN jsonb_build_object(
    'note', to_jsonb(v_note_row),
    'client', v_updated_client,
    'movement', v_movement,
    'inventory', v_inv_rows
  );
END;
$$;

-- 9. RPC atómica: Registrar abono a cuenta de cliente
CREATE OR REPLACE FUNCTION public.rpc_register_client_payment(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_client_id TEXT := p_payload->>'client_id';
  v_amount NUMERIC(12, 2) := GREATEST(0, COALESCE((p_payload->>'amount_usd')::NUMERIC, 0));
  v_method TEXT := p_payload->>'method';
  v_exchange_rate NUMERIC(12, 4) := COALESCE((p_payload->>'exchange_rate')::NUMERIC, 0);
  v_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'entry_date'), CURRENT_DATE);
  v_date_display TEXT := p_payload->>'date_display';
  v_time_str TEXT := p_payload->>'time_str';
  v_client_row public.clients%ROWTYPE;
  v_movement JSONB;
  v_mov_id TEXT;
BEGIN
  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'El monto del abono debe ser mayor a cero.';
  END IF;

  SELECT * INTO v_client_row FROM public.clients WHERE id = v_client_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cliente no encontrado.';
  END IF;

  UPDATE public.clients
    SET balance_usd = GREATEST(0, ROUND((balance_usd - v_amount)::NUMERIC, 2))
    WHERE id = v_client_id
    RETURNING * INTO v_client_row;

  v_mov_id := 'mov-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
  INSERT INTO public.cash_movements (
    id, date, entry_date, time, concept, method, amount_usd,
    client_id, reference_id, exchange_rate
  ) VALUES (
    v_mov_id,
    v_date_display,
    v_entry_date,
    v_time_str,
    'Abono Cuenta (' || v_client_row.name || ')',
    v_method,
    v_amount,
    v_client_row.id,
    v_client_row.id,
    v_exchange_rate
  )
  RETURNING to_jsonb(cash_movements.*) INTO v_movement;

  RETURN jsonb_build_object(
    'client', to_jsonb(v_client_row),
    'movement', v_movement
  );
END;
$$;

-- 10. RPC atómica: Registrar abono a una orden activa
CREATE OR REPLACE FUNCTION public.rpc_add_order_deposit(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_order_id TEXT := p_payload->>'order_id';
  v_amount NUMERIC(12, 2) := GREATEST(0, COALESCE((p_payload->>'amount_usd')::NUMERIC, 0));
  v_method TEXT := p_payload->>'method';
  v_exchange_rate NUMERIC(12, 4) := COALESCE((p_payload->>'exchange_rate')::NUMERIC, 0);
  v_entry_date DATE := COALESCE(public.parse_display_date(p_payload->>'entry_date'), CURRENT_DATE);
  v_date_display TEXT := p_payload->>'date_display';
  v_time_str TEXT := p_payload->>'time_str';
  v_order_row public.workshop_orders%ROWTYPE;
  v_dep_id TEXT;
  v_mov_id TEXT;
  v_movement JSONB;
BEGIN
  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'El monto del abono debe ser mayor a cero.';
  END IF;

  SELECT * INTO v_order_row FROM public.workshop_orders WHERE id = v_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orden % no encontrada.', v_order_id;
  END IF;

  v_dep_id := 'dep-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
  UPDATE public.workshop_orders
    SET deposits = COALESCE(deposits, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'id', v_dep_id,
        'date', v_date_display,
        'amountUsd', v_amount,
        'method', v_method
      )
    )
    WHERE id = v_order_id
    RETURNING * INTO v_order_row;

  v_mov_id := 'mov-' || floor(extract(epoch FROM clock_timestamp()) * 1000)::BIGINT::TEXT;
  INSERT INTO public.cash_movements (
    id, date, entry_date, time, concept, method, amount_usd,
    client_id, reference_id, exchange_rate
  ) VALUES (
    v_mov_id,
    v_date_display,
    v_entry_date,
    v_time_str,
    'Abono ' || v_order_id || ' (' || v_order_row.client_name || ')',
    v_method,
    v_amount,
    v_order_row.client_id,
    v_order_id,
    v_exchange_rate
  )
  RETURNING to_jsonb(cash_movements.*) INTO v_movement;

  RETURN jsonb_build_object(
    'order', to_jsonb(v_order_row),
    'movement', v_movement
  );
END;
$$;

-- Permisos de ejecución solo para usuarios autenticados
GRANT EXECUTE ON FUNCTION public.next_doc_id(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_close_cash_day(NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_confirm_pos_sale(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_approve_quote(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_confirm_dispatch(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_register_client_payment(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_add_order_deposit(JSONB) TO authenticated;
