import { DEFAULT_WORKSHOP_CONFIG } from '../data/initialData';
import { supabase } from '../lib/supabase';
import type {
  CashExpense,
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
}

export function formatSupabaseError(err: unknown): string {
  const e = err as { code?: string; message?: string; details?: string } | null;
  const code = String(e?.code || '');
  const raw = String(e?.message || e?.details || err || '').trim();
  const lower = raw.toLowerCase();

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('could not find the table') ||
    lower.includes('does not exist')
  ) {
    return 'Faltan las tablas en Supabase. Ejecuta supabase/schema.sql en SQL Editor.';
  }
  if (
    code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permiso denegado (RLS). Revisa las políticas en supabase/schema.sql e inicia sesión con Supabase Auth.';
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
    return raw.length > 140 ? `${raw.slice(0, 140)}…` : raw;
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
    status: (row.status as QuoteStatus) || 'Pendiente',
    notes: String(row.notes || ''),
    items: Array.isArray(row.items) ? (row.items as LineItem[]) : [],
  };
}

function mapQuoteToDb(quote: Quote) {
  return {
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
  return {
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
  return {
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
}

function mapCashMovementFromDb(row: Record<string, unknown>): CashMovement {
  return {
    id: String(row.id),
    date: String(row.date || ''),
    time: String(row.time || ''),
    concept: String(row.concept || ''),
    method: (row.method as NonCreditPaymentMethod) || 'USD Efectivo',
    amountUsd: Number(row.amount_usd || 0),
  };
}

function mapCashExpenseFromDb(row: Record<string, unknown>): CashExpense {
  return {
    id: String(row.id),
    date: String(row.date || ''),
    time: String(row.time || ''),
    concept: String(row.concept || ''),
    category: String(row.category || ''),
    method: (row.method as NonCreditPaymentMethod) || 'USD Efectivo',
    amountUsd: Number(row.amount_usd || 0),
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
    inRes,
    outRes,
  ] = await Promise.all([
    supabase.from('workshop_config').select('*').eq('id', 'main').maybeSingle(),
    supabase.from('inventory_items').select('*').order('created_at', { ascending: false }),
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase.from('quotes').select('*').order('created_at', { ascending: false }),
    supabase.from('workshop_orders').select('*').order('created_at', { ascending: false }),
    supabase.from('delivery_notes').select('*').order('created_at', { ascending: false }),
    supabase.from('cash_movements').select('*').order('created_at', { ascending: false }),
    supabase.from('cash_expenses').select('*').order('created_at', { ascending: false }),
  ]);

  const firstError =
    cfgRes.error ||
    invRes.error ||
    cliRes.error ||
    quoRes.error ||
    ordRes.error ||
    noteRes.error ||
    inRes.error ||
    outRes.error;

  if (firstError) {
    throw firstError;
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
  };
}

/* ---------------- MUTATION HELPERS ---------------- */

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
  const { error } = await supabase.from('cash_movements').upsert({
    id: mov.id,
    date: mov.date,
    time: mov.time,
    concept: mov.concept,
    method: mov.method,
    amount_usd: mov.amountUsd,
  });
  if (error) throw error;
}

export async function saveCashExpenseToDb(exp: CashExpense): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cash_expenses').upsert({
    id: exp.id,
    date: exp.date,
    time: exp.time,
    concept: exp.concept,
    category: exp.category,
    method: exp.method,
    amount_usd: exp.amountUsd,
  });
  if (error) throw error;
}

export async function deleteCashExpenseFromDb(expenseId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('cash_expenses').delete().eq('id', expenseId);
  if (error) throw error;
}

export async function clearCashDayFromDb(): Promise<void> {
  if (!supabase) return;
  const [inRes, outRes] = await Promise.all([
    supabase.from('cash_movements').delete().neq('id', ''),
    supabase.from('cash_expenses').delete().neq('id', ''),
  ]);
  if (inRes.error) throw inRes.error;
  if (outRes.error) throw outRes.error;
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
    const { error } = await supabase.from('cash_movements').upsert(
      data.cashMovements.map((mov) => ({
        id: mov.id,
        date: mov.date,
        time: mov.time,
        concept: mov.concept,
        method: mov.method,
        amount_usd: mov.amountUsd,
      }))
    );
    if (error) throw error;
  }
  if (data.cashExpenses.length > 0) {
    const { error } = await supabase.from('cash_expenses').upsert(
      data.cashExpenses.map((exp) => ({
        id: exp.id,
        date: exp.date,
        time: exp.time,
        concept: exp.concept,
        category: exp.category,
        method: exp.method,
        amount_usd: exp.amountUsd,
      }))
    );
    if (error) throw error;
  }
}
