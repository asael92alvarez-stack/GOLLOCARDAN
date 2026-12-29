export type TabId =
  | 'inicio'
  | 'cotizaciones'
  | 'taller'
  | 'despacho'
  | 'inventario'
  | 'clientes';

export type QuoteStatus = 'Borrador' | 'Pendiente' | 'Enviada' | 'Aprobada' | 'Rechazada';

export type OrderStatus = 'Recibido' | 'En Proceso' | 'Listo para Despacho';

export type PaymentMethod =
  | 'USD Efectivo'
  | 'Bs Efectivo'
  | 'Pago Móvil'
  | 'Transferencia'
  | 'Crédito';

export type NonCreditPaymentMethod = Exclude<PaymentMethod, 'Crédito'>;

export interface WorkshopConfig {
  name: string;
  subtitle: string;
  rif: string;
  phone: string;
  address: string;
  technicians: string[];
  adminUser: string;
  adminPass: string;
  defaultCredentialsInUse: boolean;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  costUsd: number;
  priceUsd: number;
}

export interface Client {
  id: string;
  name: string;
  rif: string;
  phone: string;
  balanceUsd: number;
  equipmentHistory: string[];
}

export interface LineItem {
  id: string;
  type: 'service' | 'part';
  inventoryId?: string;
  sku?: string;
  description: string;
  qty: number;
  unitPriceUsd: number;
  maxStock?: number;
}

export interface Quote {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  machinery: string;
  date: string;
  entryDate?: string;
  exchangeRate?: number;
  status: QuoteStatus;
  notes: string;
  items: LineItem[];
}

export interface OrderDeposit {
  id: string;
  date: string;
  amountUsd: number;
  method: NonCreditPaymentMethod;
}

export interface InternalConsumption {
  id: string;
  inventoryId: string;
  name: string;
  qty: number;
  costUsd: number;
}

export interface WorkshopOrder {
  id: string;
  quoteId: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  machinery: string;
  technician: string;
  date: string;
  entryDate?: string;
  status: OrderStatus;
  notes: string;
  items: LineItem[];
  deposits: OrderDeposit[];
  internalConsumption: InternalConsumption[];
  photos: {
    before: string | null;
    after: string | null;
  };
}

export interface DeliveryNote {
  id: string;
  orderId: string;
  clientId: string;
  clientName: string;
  clientRif: string;
  clientPhone: string;
  machinery: string;
  technician: string;
  date: string;
  entryDate?: string;
  paymentMethod: PaymentMethod;
  exchangeRate: number;
  totalUsd: number;
  paidPreviouslyUsd: number;
  paidAtDispatchUsd: number;
  totalBs: number;
  items: LineItem[];
}

export interface CashMethodBreakdown {
  method: string;
  inUsd: number;
  outUsd: number;
  netUsd: number;
}

export interface CashClosure {
  id: string;
  closedAt: string;
  exchangeRate: number;
  totalInUsd: number;
  totalOutUsd: number;
  netUsd: number;
  movementsCount: number;
  expensesCount: number;
  breakdown: CashMethodBreakdown[];
  notes: string;
}

export interface CashMovement {
  id: string;
  time: string;
  date: string;
  entryDate?: string;
  concept: string;
  method: NonCreditPaymentMethod;
  amountUsd: number;
  clientId?: string | null;
  referenceId?: string | null;
  exchangeRate?: number;
  closureId?: string | null;
}

export interface CashExpense {
  id: string;
  time: string;
  date: string;
  entryDate?: string;
  concept: string;
  category: string;
  method: NonCreditPaymentMethod;
  amountUsd: number;
  exchangeRate?: number;
  closureId?: string | null;
}

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface StampState {
  id: number;
  label: string;
  sub?: string;
  color: 'emerald' | 'amber';
}

export interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export interface WorkshopBackup {
  version: number;
  exportedAt: string;
  workshopConfig: WorkshopConfig;
  exchangeRate: number;
  inventory: InventoryItem[];
  clients: Client[];
  quotes: Quote[];
  orders: WorkshopOrder[];
  dispatches: DeliveryNote[];
  cashMovements: CashMovement[];
  cashExpenses: CashExpense[];
  cashClosures?: CashClosure[];
}

export type UserRole = 'admin' | 'caja' | 'taller';

export interface UserRoleEntry {
  userId: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  createdAt: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
}

