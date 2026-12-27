import type {
  CashExpense,
  CashMovement,
  Client,
  DeliveryNote,
  InventoryItem,
  NonCreditPaymentMethod,
  PaymentMethod,
  Quote,
  WorkshopConfig,
  WorkshopOrder,
} from '../types';

export const DEFAULT_WORKSHOP_CONFIG: WorkshopConfig = {
  name: 'Gollo Cardan',
  subtitle: 'Soldadura Agrícola · Tornería · Cardanes y Repuestos',
  rif: 'J-40998877-1',
  phone: '0414-555-0011',
  address: 'Zona Industrial Agrícola, Galpón 4',
  technicians: [
    'Carlos Méndez (Tornero)',
    'José Rivas (Soldador)',
    'Luis Parra (Soldador / Ayudante)',
  ],
  adminUser: 'admin',
  adminPass: '123456',
  defaultCredentialsInUse: true,
};

export const INITIAL_INVENTORY: InventoryItem[] = [];

export const INITIAL_CLIENTS: Client[] = [];

export const INITIAL_QUOTES: Quote[] = [];

export const INITIAL_ORDERS: WorkshopOrder[] = [];

export const INITIAL_DISPATCHES: DeliveryNote[] = [];

export const INITIAL_CASH_MOVEMENTS: CashMovement[] = [];

export const INITIAL_CASH_EXPENSES: CashExpense[] = [];

export const CATEGORIES = [
  'Todos',
  'Crucetas y Cardanes',
  'Electrodos y Soldadura',
  'Discos y Abrasivos',
  'Rodamientos',
  'Materiales de Torno',
];

export const EXPENSE_CATEGORIES = [
  'Gases e Insumos',
  'Compra Repuestos',
  'Comida / Viáticos',
  'Adelanto Técnico',
  'Servicios / Otros',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'USD Efectivo',
  'Bs Efectivo',
  'Pago Móvil',
  'Transferencia',
  'Crédito',
];

export const NON_CREDIT_PAYMENT_METHODS: NonCreditPaymentMethod[] = [
  'USD Efectivo',
  'Bs Efectivo',
  'Pago Móvil',
  'Transferencia',
];

export const INPUT_CLS =
  'w-full px-3.5 py-2.5 bg-white/95 border border-zinc-300/90 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]';

export const SELECT_CLS =
  'w-full px-3.5 py-2.5 bg-white/95 border border-zinc-300/90 rounded-xl text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]';
