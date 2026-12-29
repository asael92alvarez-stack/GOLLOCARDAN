import { DEFAULT_WORKSHOP_CONFIG } from '../data/initialData';
import { supabase } from '../lib/supabase';
import type {
  AuditLogEntry,
  CashClosure,
  CashExpense,
  CashMethodBreakdown,
  CashMovement,
  Client,
  DeliveryNote,
  InternalConsumption,
  InventoryItem,
  LineItem,
  NonCreditPaymentMethod,
  OrderDeposit,
  OrderStatus,
  PaymentMethod,
  Quote,
  QuoteStatus,
  UserRole,
  UserRoleEntry,
  WorkshopConfig,
  WorkshopOrder,
} from '../types';

export interface HydratedWorkshopData {
  workshopConfig: WorkshopConfig;
  exchangeRate: number;
  inventory: InventoryItem[];
  clients: Client[];
  quotes: Quote[];
  orders: WorkshopOrder[];
  dispatches: DeliveryNote[];
  cashMovements: CashMovement[];
  cashExpenses: CashExpense[];
  cashClosures: CashClosure[];
  phase1Ready?: boolean;
}

// Tracks whether the Phase 1 SQL migration (cash_closures, entry_date, RPCs)
// is installed on the connected Supabase database.
let phase1Ready = false;

export function isPhase1SchemaReady(): boolean {
  return phase1Ready;
}

// Tracks whether the Phase 2 SQL migration (user_roles, audit_logs, order-photos)
// is installed on the connected Supabase database.
let phase2Ready = false;

export function isPhase2SchemaReady(): boolean {
  return phase2Ready;
}

function isMissingPhase2Object(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  const code = String(e?.code || '');
  const msg = String(e?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    msg.includes('user_roles') ||
    msg.includes('audit_logs') ||
    msg.includes('rpc_log_audit') ||
    msg.includes('could not find the function') ||
    msg.includes('could not find the table')
  );
}

function isMissingPhase1Object(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  const code = String(e?.code || '');
  const msg = String(e?.message || '').toLowerCase();
  return (
    code === '42703' || // undefined column
    code === 'PGRST202' || // function not found in schema cache
    code === 'PGRST204' || // column not found in schema cache
    code === 'PGRST205' || // table not found in schema cache
    msg.includes('cash_closures') ||
    msg.includes('closure_id') ||
    msg.includes('entry_date') ||
    msg.includes('could not find the function')
  );
}

export function formatSupabaseError(err: unknown): string {
  const e = err as { code?: string; message?: string; details?: string } | null;
  const code = String(e?.code || '');
  const raw = String(e?.message || e?.details || err || '').trim();
  const lower = raw.toLowerCase();

  if (code === 'PGRST202' || code === '42703' || code === 'PGRST204') {
    return 'Falta ejecutar la migración Fase 1 (supabase/migrations/20261228_phase1_integrity.sql) en Supabase SQL Editor.';
  }
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('could not find the table') ||
    lower.includes('does not exist')
  ) {
    return 'Faltan las tablas en Supabase. Ejecuta supabase/schema.sql y la migración Fase 1 en SQL Editor.';
  }
  if (
    code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permiso denegado (RLS). Revisa las políticas en Supabase e inicia sesión con tu cuenta de Supabase Auth.';
  }
  if (code === '23505' || lower.includes('duplicate key')) {
    return 'Registro duplicado (el SKU o ID ya existe en Supabase).';
  }
  if (code === '23503' || lower.includes('foreign key')) {
    return 'Falta un cliente/registro relacionado en Supabase.';
  }
  if (code === '23514' || lower.includes('check constraint')) {
    return `Valor rechazado por la tabla: ${raw.slice(0, 110)}`;
  }
  if (raw) {
    return raw.length > 160 ? `${raw.slice(0, 160)}…` : raw;
  }
  return 'No se pudo conectar con Supabase.';
}

/* ---------------- ROW MAPPERS ---------------- */

function mapInventoryFromDb(row: Record<string, unknown>): InventoryItem {
  return {
    id: String(row.id),
    sku: String(row.sku || ''),
    name: String(row.name || ''),
    category: String(row.category || ''),
    stock: Number(row.stock || 0),
    minStock: Number(row.min_stock || 0),
    costUsd: Number(row.cost_usd || 0),
    priceUsd: Number(row.price_usd || 0),
  };
}

function mapInventoryToDb(item: InventoryItem) {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    category: item.category,
    stock: item.stock,
    min_stock: item.minStock,
    cost_usd: item.costUsd,
    price_usd: item.priceUsd,
  };
}

function mapClientFromDb(row: Record<string, unknown>): Client {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    rif: String(row.rif || 'N/A'),
    phone: String(row.phone || ''),
    balanceUsd: Number(row.balance_usd || 0),
    equipmentHistory: Array.isArray(row.equipment_history)
      ? (row.equipment_history as string[])
      : [],
  };
}

function mapClientToDb(client: Client) {
  return {
    id: client.id,
    name: client.name,
    rif: client.rif,
    phone: client.phone,
    balance_usd: client.balanceUsd,
    equipment_history: client.equipmentHistory,
  };
}

function mapQuoteFromDb(row: Record<string, unknown>): Quote {
  return {
    id: String(row.id),
    clientId: String(row.client_id || ''),
    clientName: String(row.client_name || ''),
    clientPhone: String(row.client_phone || ''),
    machinery: String(row.machinery || ''),
    date: String(row.date || ''),
    entryDate: row.entry_date ? String(row.entry_date) : undefined,
    exchangeRate: row.exchange_rate ? Number(row.exchange_rate) : undefined,
    status: (row.status as QuoteStatus) || 'Pendiente',
    notes: String(row.notes || ''),
    items: Array.isArray(row.items) ? (row.items as LineItem[]) : [],
  };
}

function mapQuoteToDb(quote: Quote) {
  const base: Record<string, unknown> = {
    id: quote.id,
    client_id: quote.clientId || null,
    client_name: quote.clientName,
    client_phone: quote.clientPhone,
    machinery: quote.machinery,
    date: quote.date,
    status: quote.status,
    notes: quote.notes,
    items: quote.items,
  };
  if (phase1Ready) {
    base.entry_date = quote.entryDate || null;
    base.exchange_rate = quote.exchangeRate ?? null;
  }
  return base;
}

function mapOrderFromDb(row: Record<string, unknown>): WorkshopOrder {
  return {
    id: String(row.id),
    quoteId: String(row.quote_id || ''),
    clientId: String(row.client_id || ''),
    clientName: String(row.client_name || ''),
    clientPhone: String(row.client_phone || ''),
    machinery: String(row.machinery || ''),
    technician: String(row.technician || 'Sin asignar'),
    date: String(row.date || ''),
    entryDate: row.entry_date ? String(row.entry_date) : undefined,
    status: (row.status as OrderStatus) || 'Recibido',
    notes: String(row.notes || ''),
    items: Array.isArray(row.items) ? (row.items as LineItem[]) : [],
    deposits: Array.isArray(row.deposits) ? (row.deposits as OrderDeposit[]) : [],
    internalConsumption: Array.isArray(row.internal_consumption)
      ? (row.internal_consumption as InternalConsumption[])
      : [],
    photos: {
      before: (row.photo_before as string | null) ?? null,
      after: (row.photo_after as string | null) ?? null,
    },
  };
}

function mapOrderToDb(order: WorkshopOrder) {
  const base: Record<string, unknown> = {
    id: order.id,
    quote_id: order.quoteId,
    client_id: order.clientId || null,
    client_name: order.clientName,
    client_phone: order.clientPhone,
    machinery: order.machinery,
    technician: order.technician,
    date: order.date,
    status: order.status,
    notes: order.notes,
    items: order.items,
    deposits: order.deposits,
    internal_consumption: order.internalConsumption,
    photo_before: order.photos?.before ?? null,
    photo_after: order.photos?.after ?? null,
  };
  if (phase1Ready) {
    base.entry_date = order.entryDate || null;
  }
  return base;
}

function mapDeliveryNoteFromDb(row: Record<string, unknown>): DeliveryNote {
  return {
    id: String(row.id),
    orderId: String(row.order_id || ''),
    clientId: String(row.client_id || ''),
    clientName: String(row.client_name || ''),
    clientRif: String(row.client_rif || 'N/A'),
    clientPhone: String(row.client_phone || ''),
    machinery: String(row.machinery || ''),
    technician: String(row.technician || ''),
    date: String(row.date || ''),
    entryDate: row.entry_date ? String(row.entry_date) : undefined,
    paymentMethod: (row.payment_method as PaymentMethod) || 'USD Efectivo',
    exchangeRate: Number(row.exchange_rate || 0),
    totalUsd: Number(row.total_usd || 0),
    paidPreviouslyUsd: Number(row.paid_previously_usd || 0),
    paidAtDispatchUsd: Number(row.paid_at_dispatch_usd || 0),
    totalBs: Number(row.total_bs || 0),
    items: Array.isArray(row.items) ? (row.items as LineItem[]) : [],
  };
}

function mapDeliveryNoteToDb(note: DeliveryNote) {
  const base: Record<string, unknown> = {
    id: note.id,
    order_id: note.orderId,
    client_id: note.clientId,
    client_name: note.clientName,
    client_rif: note.clientRif,
    client_phone: note.clientPhone,
    machinery: note.machinery,
    technician: note.technician,
    date: note.date,
    payment_method: note.paymentMethod,
    exchange_rate: note.exchangeRate,
    total_usd: note.totalUsd,
    paid_previously_usd: note.paidPreviouslyUsd,
    paid_at_dispatch_usd: note.paidAtDispatchUsd,
    total_bs: note.totalBs,
    items: note.items,
  };
  if (phase1Ready) {
    base.entry_date = note.entryDate || null;
  }
  return base;
}

function mapCashMovementFromDb(row: Record<string, unknown>): CashMovement {
  return {
    id: String(row.id),
    date: String(row.date || ''),
    entryDate: row.entry_date ? String(row.entry_date) : undefined,
    time: String(row.time || ''),
    concept: String(row.concept || ''),
    method: (row.method as NonCreditPaymentMethod) || 'USD Efectivo',
    amountUsd: Number(row.amount_usd || 0),
    clientId: row.client_id ? String(row.client_id) : null,
    referenceId: row.reference_id ? String(row.reference_id) : null,
    exchangeRate: row.exchange_rate ? Number(row.exchange_rate) : undefined,
    closureId: row.closure_id ? String(row.closure_id) : null,
  };
}

function mapCashMovementToDb(mov: CashMovement) {
  const base: Record<string, unknown> = {
    id: mov.id,
    date: mov.date,
    time: mov.time,
    concept: mov.concept,
    method: mov.method,
    amount_usd: mov.amountUsd,
  };
  if (phase1Ready) {
    base.entry_date = mov.entryDate || null;
    base.client_id = mov.clientId || null;
    base.reference_id = mov.referenceId || null;
    base.exchange_rate = mov.exchangeRate ?? null;
    base.closure_id = mov.closureId ?? null;
  }
  return base;
}

function mapCashExpenseFromDb(row: Record<string, unknown>): CashExpense {
  return {
    id: String(row.id),
    date: String(row.date || ''),
    entryDate: row.entry_date ? String(row.entry_date) : undefined,
    time: String(row.time || ''),
    concept: String(row.concept || ''),
    category: String(row.category || ''),
    method: (row.method as NonCreditPaymentMethod) || 'USD Efectivo',
    amountUsd: Number(row.amount_usd || 0),
    exchangeRate: row.exchange_rate ? Number(row.exchange_rate) : undefined,
    closureId: row.closure_id ? String(row.closure_id) : null,
  };
}

function mapCashExpenseToDb(exp: CashExpense) {
  const base: Record<string, unknown> = {
    id: exp.id,
    date: exp.date,
    time: exp.time,
    concept: exp.concept,
    category: exp.category,
    method: exp.method,
    amount_usd: exp.amountUsd,
  };
  if (phase1Ready) {
    base.entry_date = exp.entryDate || null;
    base.exchange_rate = exp.exchangeRate ?? null;
    base.closure_id = exp.closureId ?? null;
  }
  return base;
}

function mapCashClosureFromDb(row: Record<string, unknown>): CashClosure {
  return {
    id: String(row.id),
    closedAt: String(row.closed_at || ''),
    exchangeRate: Number(row.exchange_rate || 0),
    totalInUsd: Number(row.total_in_usd || 0),
    totalOutUsd: Number(row.total_out_usd || 0),
    netUsd: Number(row.net_usd || 0),
    movementsCount: Number(row.movements_count || 0),
    expensesCount: Number(row.expenses_count || 0),
    breakdown: Array.isArray(row.breakdown)
      ? (row.breakdown as CashMethodBreakdown[])
      : [],
    notes: String(row.notes || ''),
  };
}

/* ---------------- FETCH ALL ---------------- */

export async function fetchAllWorkshopData(): Promise<HydratedWorkshopData> {
  if (!supabase) {
    throw new Error('Supabase no está configurado');
  }

  const [
    cfgRes,
    invRes,
    cliRes,
    quoRes,
    ordRes,
    noteRes,
    closuresRes,
  ] = await Promise.all([
    supabase.from('workshop_config').select('*').eq('id', 'main').maybeSingle(),
    supabase.from('inventory_items').select('*').order('created_at', { ascending: false }),
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase.from('quotes').select('*').order('created_at', { ascending: false }),
    supabase.from('workshop_orders').select('*').order('created_at', { ascending: false }),
    supabase.from('delivery_notes').select('*').order('created_at', { ascending: false }),
    supabase.from('cash_closures').select('*').order('closed_at', { ascending: false }),
  ]);

  const baseError =
    cfgRes.error ||
    invRes.error ||
    cliRes.error ||
    quoRes.error ||
    ordRes.error ||
    noteRes.error;

  if (baseError) {
    throw baseError;
  }

  const hasClosuresTable = !closuresRes.error;
  if (closuresRes.error && !isMissingPhase1Object(closuresRes.error)) {
    throw closuresRes.error;
  }

  // Only load open shift rows when the Phase 1 closure_id column is installed
  let inRes = hasClosuresTable
    ? await supabase
        .from('cash_movements')
        .select('*')
        .is('closure_id', null)
        .order('created_at', { ascending: false })
    : await supabase.from('cash_movements').select('*').order('created_at', { ascending: false });

  let outRes = hasClosuresTable
    ? await supabase
        .from('cash_expenses')
        .select('*')
        .is('closure_id', null)
        .order('created_at', { ascending: false })
    : await supabase.from('cash_expenses').select('*').order('created_at', { ascending: false });

  if (
    hasClosuresTable &&
    ((inRes.error && isMissingPhase1Object(inRes.error)) ||
      (outRes.error && isMissingPhase1Object(outRes.error)))
  ) {
    phase1Ready = false;
    [inRes, outRes] = await Promise.all([
      supabase.from('cash_movements').select('*').order('created_at', { ascending: false }),
      supabase.from('cash_expenses').select('*').order('created_at', { ascending: false }),
    ]);
  } else {
    phase1Ready = hasClosuresTable;
  }

  const cashError = inRes.error || outRes.error;
  if (cashError) {
    throw cashError;
  }

  const cfgRow = cfgRes.data as Record<string, unknown> | null;
  const workshopConfig: WorkshopConfig = cfgRow
    ? {
        ...DEFAULT_WORKSHOP_CONFIG,
        name: String(cfgRow.name || DEFAULT_WORKSHOP_CONFIG.name),
        subtitle: String(cfgRow.subtitle || DEFAULT_WORKSHOP_CONFIG.subtitle),
        rif: String(cfgRow.rif || ''),
        phone: String(cfgRow.phone || ''),
        address: String(cfgRow.address || ''),
        technicians: Array.isArray(cfgRow.technicians)
          ? (cfgRow.technicians as string[])
          : DEFAULT_WORKSHOP_CONFIG.technicians,
        defaultCredentialsInUse: false,
      }
    : DEFAULT_WORKSHOP_CONFIG;

  return {
    workshopConfig,
    exchangeRate: cfgRow?.exchange_rate ? Number(cfgRow.exchange_rate) : 48.5,
    inventory: (invRes.data || []).map((r) => mapInventoryFromDb(r as Record<string, unknown>)),
    clients: (cliRes.data || []).map((r) => mapClientFromDb(r as Record<string, unknown>)),
    quotes: (quoRes.data || []).map((r) => mapQuoteFromDb(r as Record<string, unknown>)),
    orders: (ordRes.data || []).map((r) => mapOrderFromDb(r as Record<string, unknown>)),
    dispatches: (noteRes.data || []).map((r) => mapDeliveryNoteFromDb(r as Record<string, unknown>)),
    cashMovements: (inRes.data || []).map((r) => mapCashMovementFromDb(r as Record<string, unknown>)),
    cashExpenses: (outRes.data || []).map((r) => mapCashExpenseFromDb(r as Record<string, unknown>)),
    cashClosures: hasClosuresTable
      ? (closuresRes.data || []).map((r) => mapCashClosureFromDb(r as Record<string, unknown>))
      : [],
    phase1Ready,
  };
}

/* ---------------- SEQUENCE & ATOMIC RPC HELPERS ---------------- */

export async function getNextDocIdFromDb(prefix: 'COT' | 'OT' | 'NE' | 'CIE'): Promise<string> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('next_doc_id', { p_prefix: prefix });
  if (error) throw error;
  if (!data) throw new Error(`No se pudo generar el correlativo ${prefix}`);
  return String(data);
}

export async function closeCashDayAtomic(
  exchangeRate: number,
  notes = ''
): Promise<CashClosure> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_close_cash_day', {
    p_exchange_rate: exchangeRate,
    p_notes: notes,
  });
  if (error) throw error;
  return mapCashClosureFromDb(data as Record<string, unknown>);
}

export async function confirmPosSaleAtomic(payload: {
  clientId: string;
  paymentMethod: PaymentMethod;
  exchangeRate: number;
  totalUsd: number;
  entryDate: string;
  dateDisplay: string;
  timeStr: string;
  items: LineItem[];
}): Promise<{
  note: DeliveryNote;
  client: Client | null;
  movement: CashMovement | null;
  inventory: InventoryItem[];
}> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_confirm_pos_sale', {
    p_payload: {
      client_id: payload.clientId,
      payment_method: payload.paymentMethod,
      exchange_rate: payload.exchangeRate,
      total_usd: payload.totalUsd,
      entry_date: payload.entryDate,
      date_display: payload.dateDisplay,
      time_str: payload.timeStr,
      items: payload.items,
    },
  });
  if (error) throw error;
  const res = data as Record<string, unknown>;
  return {
    note: mapDeliveryNoteFromDb(res.note as Record<string, unknown>),
    client: res.client ? mapClientFromDb(res.client as Record<string, unknown>) : null,
    movement: res.movement ? mapCashMovementFromDb(res.movement as Record<string, unknown>) : null,
    inventory: Array.isArray(res.inventory)
      ? (res.inventory as Record<string, unknown>[]).map(mapInventoryFromDb)
      : [],
  };
}

export async function approveQuoteAtomic(payload: {
  quoteId: string;
  technician: string;
  depositUsd: number;
  method: NonCreditPaymentMethod;
  exchangeRate: number;
  orderDateDisplay: string;
  orderEntryDate: string;
  depositDateDisplay: string;
  depositEntryDate: string;
  timeStr: string;
}): Promise<{
  quote: Quote;
  order: WorkshopOrder;
  client: Client | null;
  movement: CashMovement | null;
}> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_approve_quote', {
    p_payload: {
      quote_id: payload.quoteId,
      technician: payload.technician,
      deposit_usd: payload.depositUsd,
      method: payload.method,
      exchange_rate: payload.exchangeRate,
      order_date_display: payload.orderDateDisplay,
      order_entry_date: payload.orderEntryDate,
      deposit_date_display: payload.depositDateDisplay,
      deposit_entry_date: payload.depositEntryDate,
      time_str: payload.timeStr,
    },
  });
  if (error) throw error;
  const res = data as Record<string, unknown>;
  return {
    quote: mapQuoteFromDb(res.quote as Record<string, unknown>),
    order: mapOrderFromDb(res.order as Record<string, unknown>),
    client: res.client ? mapClientFromDb(res.client as Record<string, unknown>) : null,
    movement: res.movement ? mapCashMovementFromDb(res.movement as Record<string, unknown>) : null,
  };
}

export async function confirmDispatchAtomic(payload: {
  orderId: string;
  paymentMethod: PaymentMethod;
  exchangeRate: number;
  entryDate: string;
  dateDisplay: string;
  timeStr: string;
}): Promise<{
  note: DeliveryNote;
  client: Client | null;
  movement: CashMovement | null;
  inventory: InventoryItem[];
}> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_confirm_dispatch', {
    p_payload: {
      order_id: payload.orderId,
      payment_method: payload.paymentMethod,
      exchange_rate: payload.exchangeRate,
      entry_date: payload.entryDate,
      date_display: payload.dateDisplay,
      time_str: payload.timeStr,
    },
  });
  if (error) throw error;
  const res = data as Record<string, unknown>;
  return {
    note: mapDeliveryNoteFromDb(res.note as Record<string, unknown>),
    client: res.client ? mapClientFromDb(res.client as Record<string, unknown>) : null,
    movement: res.movement ? mapCashMovementFromDb(res.movement as Record<string, unknown>) : null,
    inventory: Array.isArray(res.inventory)
      ? (res.inventory as Record<string, unknown>[]).map(mapInventoryFromDb)
      : [],
  };
}

export async function registerClientPaymentAtomic(payload: {
  clientId: string;
  amountUsd: number;
  method: NonCreditPaymentMethod;
  exchangeRate: number;
  entryDate: string;
  dateDisplay: string;
  timeStr: string;
}): Promise<{
  client: Client;
  movement: CashMovement;
}> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_register_client_payment', {
    p_payload: {
      client_id: payload.clientId,
      amount_usd: payload.amountUsd,
      method: payload.method,
      exchange_rate: payload.exchangeRate,
      entry_date: payload.entryDate,
      date_display: payload.dateDisplay,
      time_str: payload.timeStr,
    },
  });
  if (error) throw error;
  const res = data as Record<string, unknown>;
  return {
    client: mapClientFromDb(res.client as Record<string, unknown>),
    movement: mapCashMovementFromDb(res.movement as Record<string, unknown>),
  };
}

export async function addOrderDepositAtomic(payload: {
  orderId: string;
  amountUsd: number;
  method: NonCreditPaymentMethod;
  exchangeRate: number;
  entryDate: string;
  dateDisplay: string;
  timeStr: string;
}): Promise<{
  order: WorkshopOrder;
  movement: CashMovement;
}> {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.rpc('rpc_add_order_deposit', {
    p_payload: {
      order_id: payload.orderId,
      amount_usd: payload.amountUsd,
      method: payload.method,
      exchange_rate: payload.exchangeRate,
      entry_date: payload.entryDate,
      date_display: payload.dateDisplay,
      time_str: payload.timeStr,
    },
  });
  if (error) throw error;
  const res = data as Record<string, unknown>;
  return {
    order: mapOrderFromDb(res.order as Record<string, unknown>),
    movement: mapCashMovementFromDb(res.movement as Record<string, unknown>),
  };
}

/* ---------------- SINGLE-ROW MUTATION HELPERS ---------------- */

export async function saveConfigToDb(config: WorkshopConfig, exchangeRate: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('workshop_config').upsert({
    id: 'main',
    name: config.name,
    subtitle: config.subtitle,
    rif: config.rif,
    phone: config.phone,
    address: config.address,
    technicians: config.technicians,
    exchange_rate: exchangeRate,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function saveInventoryItemToDb(item: InventoryItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('inventory_items').upsert(mapInventoryToDb(item));
  if (error) throw error;
}

export async function saveInventoryItemsToDb(items: InventoryItem[]): Promise<void> {
  if (!supabase || items.length === 0) return;
  const { error } = await supabase.from('inventory_items').upsert(items.map(mapInventoryToDb));
  if (error) throw error;
}

export async function saveClientToDb(client: Client): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('clients').upsert(mapClientToDb(client));
  if (error) throw error;
}

export async function deleteClientFromDb(clientId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('clients').delete().eq('id', clientId);
  if (error) throw error;
}

export async function saveQuoteToDb(quote: Quote): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('quotes').upsert(mapQuoteToDb(quote));
  if (error) throw error;
}

export async function deleteQuoteFromDb(quoteId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('quotes').delete().eq('id', quoteId);
  if (error) throw error;
}

export async function saveOrderToDb(order: WorkshopOrder): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('workshop_orders').upsert(mapOrderToDb(order));
  if (error) throw error;
}

export async function deleteOrderFromDb(orderId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('workshop_orders').delete().eq('id', orderId);
  if (error) throw error;
}

export async function saveDeliveryNoteToDb(note: DeliveryNote): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('delivery_notes').upsert(mapDeliveryNoteToDb(note));
  if (error) throw error;
}

export async function saveCashMovementToDb(mov: CashMovement): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cash_movements').upsert(mapCashMovementToDb(mov));
  if (error) throw error;
}

export async function saveCashExpenseToDb(exp: CashExpense): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cash_expenses').upsert(mapCashExpenseToDb(exp));
  if (error) throw error;
}

export async function deleteCashExpenseFromDb(expenseId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cash_expenses').delete().eq('id', expenseId);
  if (error) throw error;
}

export async function syncAllDataToDb(data: HydratedWorkshopData): Promise<void> {
  if (!supabase) return;

  await saveConfigToDb(data.workshopConfig, data.exchangeRate);

  if (data.clients.length > 0) {
    const { error } = await supabase.from('clients').upsert(data.clients.map(mapClientToDb));
    if (error) throw error;
  }
  if (data.inventory.length > 0) {
    await saveInventoryItemsToDb(data.inventory);
  }
  if (data.quotes.length > 0) {
    const { error } = await supabase.from('quotes').upsert(data.quotes.map(mapQuoteToDb));
    if (error) throw error;
  }
  if (data.orders.length > 0) {
    const { error } = await supabase.from('workshop_orders').upsert(data.orders.map(mapOrderToDb));
    if (error) throw error;
  }
  if (data.dispatches.length > 0) {
    const { error } = await supabase
      .from('delivery_notes')
      .upsert(data.dispatches.map(mapDeliveryNoteToDb));
    if (error) throw error;
  }
  if (data.cashMovements.length > 0) {
    const { error } = await supabase
      .from('cash_movements')
      .upsert(data.cashMovements.map(mapCashMovementToDb));
    if (error) throw error;
  }
  if (data.cashExpenses.length > 0) {
    const { error } = await supabase
      .from('cash_expenses')
      .upsert(data.cashExpenses.map(mapCashExpenseToDb));
    if (error) throw error;
  }
}

/* ---------------- PHASE 2: RBAC, AUDIT LOG, STORAGE & REALTIME ---------------- */

export async function fetchCurrentUserRole(): Promise<{
  role: UserRole;
  email: string;
  phase2Ready: boolean;
}> {
  if (!supabase) {
    return { role: 'admin', email: '', phase2Ready: false };
  }
  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  if (!user) {
    return { role: 'admin', email: '', phase2Ready: false };
  }

  const { data, error } = await supabase
    .from('user_roles')
    .select('role, email')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    if (isMissingPhase2Object(error)) {
      phase2Ready = false;
      return { role: 'admin', email: user.email || '', phase2Ready: false };
    }
    console.warn('[fetchCurrentUserRole]', error);
    return { role: 'admin', email: user.email || '', phase2Ready: false };
  }

  phase2Ready = true;
  const rawRole = String(data?.role || 'admin');
  const role: UserRole =
    rawRole === 'admin' || rawRole === 'caja' || rawRole === 'taller' ? rawRole : 'taller';
  return {
    role,
    email: String(data?.email || user.email || ''),
    phase2Ready: true,
  };
}

export async function fetchUserRoles(): Promise<UserRoleEntry[]> {
  if (!supabase || !phase2Ready) return [];
  const { data, error } = await supabase
    .from('user_roles')
    .select('user_id, email, role, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    if (isMissingPhase2Object(error)) {
      phase2Ready = false;
      return [];
    }
    throw error;
  }

  return (data || []).map((row) => {
    const r = row as Record<string, unknown>;
    const rawRole = String(r.role || 'taller');
    return {
      userId: String(r.user_id),
      email: String(r.email || ''),
      role: (rawRole === 'admin' || rawRole === 'caja' || rawRole === 'taller'
        ? rawRole
        : 'taller') as UserRole,
      createdAt: String(r.created_at || ''),
    };
  });
}

export async function updateUserRoleInDb(userId: string, role: UserRole): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('user_roles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw error;
}

export async function fetchAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  if (!supabase || !phase2Ready) return [];
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, created_at, actor_email, actor_role, action, entity_type, entity_id, details')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingPhase2Object(error)) {
      phase2Ready = false;
      return [];
    }
    // Non-admins get RLS empty/denied; return empty gracefully
    return [];
  }

  return (data || []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: Number(r.id),
      createdAt: String(r.created_at || ''),
      actorEmail: String(r.actor_email || ''),
      actorRole: String(r.actor_role || ''),
      action: String(r.action || ''),
      entityType: String(r.entity_type || ''),
      entityId: String(r.entity_id || ''),
      details:
        r.details && typeof r.details === 'object'
          ? (r.details as Record<string, unknown>)
          : {},
    };
  });
}

export async function logAuditEvent(payload: {
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  if (!supabase || !phase2Ready) return;
  try {
    const { error } = await supabase.rpc('rpc_log_audit', {
      p_action: payload.action,
      p_entity_type: payload.entityType,
      p_entity_id: payload.entityId || '',
      p_details: payload.details || {},
    });
    if (error && !isMissingPhase2Object(error)) {
      console.warn('[audit log]', error);
    }
  } catch (err) {
    console.warn('[audit log]', err);
  }
}

const ORDER_PHOTOS_BUCKET = 'order-photos';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = /data:(.*?);base64/.exec(header || '');
  const mime = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadOrderPhotoToStorage(
  orderId: string,
  type: 'before' | 'after',
  dataUrl: string
): Promise<string> {
  if (!supabase || !dataUrl.startsWith('data:')) {
    return dataUrl;
  }

  try {
    const blob = dataUrlToBlob(dataUrl);
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `orders/${orderId}/${type}.${ext}`;

    const { error } = await supabase.storage
      .from(ORDER_PHOTOS_BUCKET)
      .upload(path, blob, { upsert: true, contentType: blob.type });

    if (error) {
      // Graceful fallback to compressed Base64 if bucket isn't created yet
      console.warn('[Storage upload fallback to base64]', error.message);
      return dataUrl;
    }

    const { data: pubData } = supabase.storage
      .from(ORDER_PHOTOS_BUCKET)
      .getPublicUrl(path);

    if (!pubData?.publicUrl) return dataUrl;
    // Cache-busting query ensures updated before/after photo displays immediately
    return `${pubData.publicUrl}?t=${Date.now()}`;
  } catch (err) {
    console.warn('[Storage upload error, using base64 fallback]', err);
    return dataUrl;
  }
}

export async function deleteOrderPhotoFromStorage(
  orderId: string,
  type: 'before' | 'after'
): Promise<void> {
  if (!supabase) return;
  try {
    const paths = ['jpg', 'png', 'webp'].map((ext) => `orders/${orderId}/${type}.${ext}`);
    await supabase.storage.from(ORDER_PHOTOS_BUCKET).remove(paths);
  } catch {
    // Best-effort cleanup
  }
}

export function subscribeToWorkshopRealtime(onRemoteChange: () => void): () => void {
  if (!supabase) return () => {};

  const tables = [
    'workshop_config',
    'inventory_items',
    'clients',
    'quotes',
    'workshop_orders',
    'delivery_notes',
    'cash_movements',
    'cash_expenses',
    'cash_closures',
  ];

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const triggerDebounced = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      onRemoteChange();
    }, 800);
  };

  let channel = supabase.channel('gollo-cardan-realtime');
  for (const table of tables) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      triggerDebounced
    );
  }

  channel.subscribe();

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    void supabase?.removeChannel(channel);
  };
}

