import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  FileText,
  Hammer,
  Home,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CashDrawer } from './components/drawers/CashDrawer';
import { ClientHistoryDrawer } from './components/drawers/ClientHistoryDrawer';
import { ConfigDrawer } from './components/drawers/ConfigDrawer';
import { OrderDetailDrawer } from './components/drawers/OrderDetailDrawer';
import { PosDrawer } from './components/drawers/PosDrawer';
import {
  PrintableDocumentDrawer,
  type PrintableDoc,
} from './components/drawers/PrintableDocumentDrawer';
import { QuoteFormDrawer } from './components/drawers/QuoteFormDrawer';
import { RateDrawer } from './components/drawers/RateDrawer';
import {
  ApproveQuoteDrawer,
  ClientFormDrawer,
  ClientPaymentDrawer,
  DispatchDrawer,
  PartDrawer,
  RestockDrawer,
} from './components/drawers/WorkflowDrawers';
import { LoginScreen } from './components/LoginScreen';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ClientsView } from './components/views/ClientsView';
import { DashboardView } from './components/views/DashboardView';
import { DispatchView } from './components/views/DispatchView';
import { InventoryView } from './components/views/InventoryView';
import { QuotesView } from './components/views/QuotesView';
import { WorkshopView } from './components/views/WorkshopView';
import {
  DEFAULT_WORKSHOP_CONFIG,
  INITIAL_CASH_EXPENSES,
  INITIAL_CASH_MOVEMENTS,
  INITIAL_CLIENTS,
  INITIAL_DISPATCHES,
  INITIAL_INVENTORY,
  INITIAL_ORDERS,
  INITIAL_QUOTES,
  NON_CREDIT_PAYMENT_METHODS,
} from './data/initialData';
import { usePersistentState } from './hooks/usePersistentState';
import type {
  CashExpense,
  CashMovement,
  Client,
  ConfirmState,
  DeliveryNote,
  InternalConsumption,
  InventoryItem,
  LineItem,
  NonCreditPaymentMethod,
  PaymentMethod,
  Quote,
  QuoteStatus,
  StampState,
  TabId,
  ToastState,
  WorkshopBackup,
  WorkshopConfig,
  WorkshopOrder,
} from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  clearCashDayFromDb,
  deleteCashExpenseFromDb,
  deleteClientFromDb,
  deleteOrderFromDb,
  deleteQuoteFromDb,
  fetchAllWorkshopData,
  formatSupabaseError,
  saveCashExpenseToDb,
  saveCashMovementToDb,
  saveClientToDb,
  saveConfigToDb,
  saveDeliveryNoteToDb,
  saveInventoryItemsToDb,
  saveInventoryItemToDb,
  saveOrderToDb,
  saveQuoteToDb,
  syncAllDataToDb,
} from './services/supabaseSync';
import {
  calcDepositsTotal,
  calcItemsTotal,
  formatUsd,
  getCurrentDateStr,
  getCurrentTimeStr,
  isoDateToDisplayDate,
  nextSequentialId,
} from './utils/format';
import { playWorkshopSound, triggerHaptic } from './utils/sound';

const DATA_STORAGE_KEYS = [
  'gc_inventory',
  'gc_clients',
  'gc_quotes',
  'gc_orders',
  'gc_dispatches',
  'gc_cash_in',
  'gc_cash_out',
];

const CLEAN_SLATE_FLAG = 'gc_clean_slate_v1';

// One-time wipe so existing browsers with previously stored demo records start at zero.
// Any new records entered afterwards are saved normally.
try {
  if (typeof window !== 'undefined' && localStorage.getItem(CLEAN_SLATE_FLAG) !== 'true') {
    for (const key of DATA_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
    localStorage.setItem(CLEAN_SLATE_FLAG, 'true');
  }
} catch {
  // Ignore storage restrictions
}

interface Spark {
  id: string;
  x: number;
  y: number;
}

export default function App() {
  // Persisted auth & preferences
  const [isAuthenticated, setIsAuthenticated] = usePersistentState<boolean>('gc_auth', false);
  const [sessionMessage, setSessionMessage] = useState('');
  const [soundEnabled, setSoundEnabled] = usePersistentState<boolean>('gc_sound', true);

  // Persisted workshop data
  const [workshopConfig, setWorkshopConfig] = usePersistentState<WorkshopConfig>(
    'gc_config',
    DEFAULT_WORKSHOP_CONFIG
  );
  const [exchangeRate, setExchangeRate] = usePersistentState<number>('gc_rate', 48.5);
  const [inventory, setInventory] = usePersistentState<InventoryItem[]>(
    'gc_inventory',
    INITIAL_INVENTORY
  );
  const [clients, setClients] = usePersistentState<Client[]>('gc_clients', INITIAL_CLIENTS);
  const [quotes, setQuotes] = usePersistentState<Quote[]>('gc_quotes', INITIAL_QUOTES);
  const [orders, setOrders] = usePersistentState<WorkshopOrder[]>('gc_orders', INITIAL_ORDERS);
  const [dispatches, setDispatches] = usePersistentState<DeliveryNote[]>(
    'gc_dispatches',
    INITIAL_DISPATCHES
  );
  const [cashMovements, setCashMovements] = usePersistentState<CashMovement[]>(
    'gc_cash_in',
    INITIAL_CASH_MOVEMENTS
  );
  const [cashExpenses, setCashExpenses] = usePersistentState<CashExpense[]>(
    'gc_cash_out',
    INITIAL_CASH_EXPENSES
  );

  // BCV sync status
  const [bcvStatus, setBcvStatus] = useState<'loading' | 'connected' | 'manual'>('loading');
  const [bcvUpdatedAt, setBcvUpdatedAt] = useState('');
  const [isSyncingBcv, setIsSyncingBcv] = useState(false);

  // Navigation & transient UI state
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [dispatchTab, setDispatchTab] = useState<'pendientes' | 'historial'>('pendientes');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [stampEffect, setStampEffect] = useState<StampState | null>(null);
  const [clickSparks, setClickSparks] = useState<Spark[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  // Drawers
  const [rateDrawerOpen, setRateDrawerOpen] = useState(false);
  const [cashDrawerOpen, setCashDrawerOpen] = useState(false);
  const [configDrawerOpen, setConfigDrawerOpen] = useState(false);
  const [posDrawerOpen, setPosDrawerOpen] = useState(false);

  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [quoteToApprove, setQuoteToApprove] = useState<Quote | null>(null);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderToDispatch, setOrderToDispatch] = useState<WorkshopOrder | null>(null);
  const [printableDoc, setPrintableDoc] = useState<PrintableDoc | null>(null);

  const [partDrawerOpen, setPartDrawerOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<InventoryItem | null>(null);
  const [restockPart, setRestockPart] = useState<InventoryItem | null>(null);

  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientForPayment, setClientForPayment] = useState<Client | null>(null);
  const [historyClient, setHistoryClient] = useState<Client | null>(null);

  // Feedback helpers
  const showToast = useCallback((message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, type === 'error' ? 9000 : 3200);
  }, []);

  const handleWorkshopClick = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest?.('button, [role="button"], label, .cursor-pointer') as
        | (HTMLElement & { disabled?: boolean })
        | null;
      if (!interactive || interactive.disabled) return;

      playWorkshopSound('click', soundEnabled);
      triggerHaptic(8);

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const x = e.clientX;
      const y = e.clientY;
      setClickSparks((prev) => [...prev.slice(-6), { id, x, y }]);
      setTimeout(() => {
        setClickSparks((prev) => prev.filter((s) => s.id !== id));
      }, 460);
    },
    [soundEnabled]
  );

  const triggerStamp = useCallback(
    (label: string, sub: string, color: 'emerald' | 'amber' = 'emerald') => {
      playWorkshopSound('stamp', soundEnabled);
      triggerHaptic([24, 35, 24]);
      const id = Date.now();
      setStampEffect({ id, label, sub, color });
      setTimeout(() => {
        setStampEffect((curr) => (curr?.id === id ? null : curr));
      }, 1350);
    },
    [soundEnabled]
  );

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast('No se pudo copiar automáticamente', 'error');
      }
    },
    [showToast]
  );

  // Live BCV rate fetch
  const fetchBcvRate = useCallback(
    async (silent = false) => {
      setIsSyncingBcv(true);
      try {
        const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
        if (!res.ok) throw new Error('API BCV error');
        const data = await res.json();
        const rate = Number(data?.promedio || data?.venta || data?.compra);
        if (!rate || Number.isNaN(rate)) throw new Error('Invalid rate');
        setExchangeRate(rate);
        setBcvStatus('connected');
        setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()}`);
        if (!silent) {
          playWorkshopSound('success', soundEnabled);
          showToast(`Tasa BCV sincronizada: ${rate.toFixed(2)} Bs/$`);
        }
      } catch {
        setBcvStatus('manual');
        if (!silent) {
          showToast('No se pudo conectar al BCV. Puedes ajustar la tasa manualmente.', 'error');
        }
      } finally {
        setIsSyncingBcv(false);
      }
    },
    [setExchangeRate, showToast, soundEnabled]
  );

  useEffect(() => {
    if (isAuthenticated) {
      fetchBcvRate(true);
    }
  }, [isAuthenticated, fetchBcvRate]);

  const [isCheckingSession, setIsCheckingSession] = useState(isSupabaseConfigured);

  const runCloudSync = useCallback(
    (task: Promise<void>) => {
      if (!isSupabaseConfigured) return;
      task.catch((err) => {
        console.error('[Supabase sync error]', err);
        showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
      });
    },
    [showToast]
  );

  const hydrateFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const data = await fetchAllWorkshopData();
      setWorkshopConfig(data.workshopConfig);
      setExchangeRate(data.exchangeRate);
      setInventory(data.inventory);
      setClients(data.clients);
      setQuotes(data.quotes);
      setOrders(data.orders);
      setDispatches(data.dispatches);
      setCashMovements(data.cashMovements);
      setCashExpenses(data.cashExpenses);
    } catch (err) {
      console.error('[Supabase load error]', err);
      showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
    }
  }, [
    setWorkshopConfig,
    setExchangeRate,
    setInventory,
    setClients,
    setQuotes,
    setOrders,
    setDispatches,
    setCashMovements,
    setCashExpenses,
    showToast,
  ]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsCheckingSession(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const hasSession = Boolean(data.session);
        setIsAuthenticated(hasSession);
        if (hasSession) {
          void hydrateFromSupabase();
        }
      })
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const hasSession = Boolean(session);
      setIsAuthenticated(hasSession);
      if (hasSession && event === 'SIGNED_IN') {
        void hydrateFromSupabase();
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [setIsAuthenticated, hydrateFromSupabase]);

  // Auth handlers & 6-hour inactivity timeout
  const handleLogin = () => {
    setSessionMessage('');
    setIsAuthenticated(true);
    playWorkshopSound('success', soundEnabled);
    if (isSupabaseConfigured) {
      void hydrateFromSupabase();
    }
  };

  const handleLogout = useCallback(
    (reason = '') => {
      if (isSupabaseConfigured && supabase) {
        void supabase.auth.signOut();
      }
      setIsAuthenticated(false);
      setSessionMessage(reason);
    },
    [setIsAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    const LIMIT_MS = 6 * 60 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        handleLogout('Sesión cerrada automáticamente tras 6 horas de inactividad.');
      }, LIMIT_MS);
    };
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, reset, { passive: true }));
    reset();
    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, reset));
    };
  }, [isAuthenticated, handleLogout]);

  // Derived KPIs and summaries
  const kpis = useMemo(() => {
    const pendingQuotes = quotes.filter(
      (q) => q.status !== 'Aprobada' && q.status !== 'Rechazada'
    ).length;
    const activeOrders = orders.filter(
      (o) => o.status === 'Recibido' || o.status === 'En Proceso'
    ).length;
    const readyToDispatch = orders.filter((o) => o.status === 'Listo para Despacho').length;
    const dailyCashInUsd = cashMovements.reduce((sum, m) => sum + Number(m.amountUsd || 0), 0);
    const dailyExpensesUsd = cashExpenses.reduce((sum, e) => sum + Number(e.amountUsd || 0), 0);
    const dailyNetCashUsd = dailyCashInUsd - dailyExpensesUsd;
    const totalReceivables = clients.reduce((sum, c) => sum + Number(c.balanceUsd || 0), 0);
    const lowStockItems = inventory.filter((i) => Number(i.stock) <= Number(i.minStock));

    return {
      pendingQuotes,
      activeOrders,
      readyToDispatch,
      dailyCashInUsd,
      dailyExpensesUsd,
      dailyNetCashUsd,
      totalReceivables,
      lowStockItems,
    };
  }, [quotes, orders, cashMovements, cashExpenses, clients, inventory]);

  const cashSummaryByMethod = useMemo(() => {
    return NON_CREDIT_PAYMENT_METHODS.map((method) => {
      const inUsd = cashMovements
        .filter((m) => m.method === method)
        .reduce((sum, m) => sum + Number(m.amountUsd || 0), 0);
      const outUsd = cashExpenses
        .filter((e) => e.method === method)
        .reduce((sum, e) => sum + Number(e.amountUsd || 0), 0);
      return { method, inUsd, outUsd, netUsd: inUsd - outUsd };
    });
  }, [cashMovements, cashExpenses]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const navItems = useMemo(
    () => [
      { id: 'inicio' as TabId, label: 'Inicio', icon: Home, badge: 0 },
      { id: 'cotizaciones' as TabId, label: 'Cotizaciones', icon: FileText, badge: kpis.pendingQuotes },
      { id: 'taller' as TabId, label: 'Taller', icon: Wrench, badge: kpis.activeOrders },
      { id: 'despacho' as TabId, label: 'Despacho', icon: Truck, badge: kpis.readyToDispatch },
      { id: 'inventario' as TabId, label: 'Almacén', icon: Package, badge: kpis.lowStockItems.length },
      { id: 'clientes' as TabId, label: 'Clientes', icon: Users, badge: 0 },
    ],
    [kpis]
  );

  // ==================== BUSINESS LOGIC HANDLERS ====================

  const handleSaveManualRate = (rate: number) => {
    setExchangeRate(rate);
    setBcvStatus('manual');
    setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()} (Manual)`);
    setRateDrawerOpen(false);
    runCloudSync(saveConfigToDb(workshopConfig, rate));
    playWorkshopSound('success', soundEnabled);
    showToast(`Tasa actualizada manualmente a ${rate.toFixed(2)} Bs/$`);
  };

  const handleSaveConfig = (next: WorkshopConfig) => {
    setWorkshopConfig(next);
    setConfigDrawerOpen(false);
    runCloudSync(saveConfigToDb(next, exchangeRate));
    playWorkshopSound('success', soundEnabled);
    showToast('Datos del taller y técnicos actualizados');
  };

  const handleExportBackup = () => {
    const backup: WorkshopBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      workshopConfig,
      exchangeRate,
      inventory,
      clients,
      quotes,
      orders,
      dispatches,
      cashMovements,
      cashExpenses,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gollo_cardan_respaldo_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<WorkshopBackup>;
        if (!Array.isArray(parsed.inventory) || !Array.isArray(parsed.clients)) {
          throw new Error('Invalid backup structure');
        }
        setConfirmState({
          title: 'Restaurar copia de seguridad',
          description:
            'Esta acción reemplazará todos los datos actuales con los del archivo seleccionado. ¿Deseas continuar?',
          confirmLabel: 'Restaurar respaldo',
          tone: 'primary',
          onConfirm: () => {
            const nextConfig = parsed.workshopConfig
              ? { ...DEFAULT_WORKSHOP_CONFIG, ...parsed.workshopConfig }
              : workshopConfig;
            const nextRate =
              typeof parsed.exchangeRate === 'number' && parsed.exchangeRate > 0
                ? parsed.exchangeRate
                : exchangeRate;
            const nextInventory = Array.isArray(parsed.inventory) ? parsed.inventory : inventory;
            const nextClients = Array.isArray(parsed.clients) ? parsed.clients : clients;
            const nextQuotes = Array.isArray(parsed.quotes) ? parsed.quotes : quotes;
            const nextOrders = Array.isArray(parsed.orders) ? parsed.orders : orders;
            const nextDispatches = Array.isArray(parsed.dispatches) ? parsed.dispatches : dispatches;
            const nextCashIn = Array.isArray(parsed.cashMovements)
              ? parsed.cashMovements
              : cashMovements;
            const nextCashOut = Array.isArray(parsed.cashExpenses)
              ? parsed.cashExpenses
              : cashExpenses;

            setWorkshopConfig(nextConfig);
            setExchangeRate(nextRate);
            setInventory(nextInventory);
            setClients(nextClients);
            setQuotes(nextQuotes);
            setOrders(nextOrders);
            setDispatches(nextDispatches);
            setCashMovements(nextCashIn);
            setCashExpenses(nextCashOut);

            runCloudSync(
              syncAllDataToDb({
                workshopConfig: nextConfig,
                exchangeRate: nextRate,
                inventory: nextInventory,
                clients: nextClients,
                quotes: nextQuotes,
                orders: nextOrders,
                dispatches: nextDispatches,
                cashMovements: nextCashIn,
                cashExpenses: nextCashOut,
              })
            );

            setConfigDrawerOpen(false);
            playWorkshopSound('success', soundEnabled);
            showToast('Respaldo restaurado correctamente');
          },
        });
      } catch {
        showToast('El archivo JSON no tiene un formato de respaldo válido', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleAddExpense = (payload: {
    concept: string;
    category: string;
    method: NonCreditPaymentMethod;
    amountUsd: number;
  }) => {
    const created: CashExpense = {
      id: `exp-${Date.now()}`,
      date: getCurrentDateStr(),
      time: getCurrentTimeStr(),
      ...payload,
    };
    setCashExpenses((prev) => [created, ...prev]);
    runCloudSync(saveCashExpenseToDb(created));
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(15);
    showToast(`Gasto registrado: -${formatUsd(payload.amountUsd)}`);
  };

  const handleDeleteExpense = (expense: CashExpense) => {
    setConfirmState({
      title: 'Eliminar gasto de caja',
      description: `¿Deseas eliminar «${expense.concept}» por ${formatUsd(expense.amountUsd)}?`,
      confirmLabel: 'Eliminar gasto',
      tone: 'danger',
      onConfirm: () => {
        setCashExpenses((prev) => prev.filter((e) => e.id !== expense.id));
        runCloudSync(deleteCashExpenseFromDb(expense.id));
        showToast('Gasto eliminado de caja');
      },
    });
  };

  const handleResetCashDay = () => {
    setConfirmState({
      title: 'Cerrar jornada de caja',
      description:
        'Se limpiarán los movimientos de ingresos y gastos de la jornada actual para iniciar un nuevo turno en cero. Exporta un CSV si deseas guardar el detalle.',
      confirmLabel: 'Cerrar jornada',
      tone: 'danger',
      onConfirm: () => {
        setCashMovements([]);
        setCashExpenses([]);
        runCloudSync(clearCashDayFromDb());
        showToast('Jornada cerrada. Caja lista para el próximo turno');
      },
    });
  };

  const handleConfirmPosSale = (payload: {
    clientId: string;
    cart: LineItem[];
    paymentMethod: PaymentMethod;
    dateIso?: string;
  }) => {
    const totalUsd = calcItemsTotal(payload.cart);
    const isCredit = payload.paymentMethod === 'Crédito';
    const entryDateStr = isoDateToDisplayDate(payload.dateIso);
    const entryTimeStr = getCurrentTimeStr();
    const client =
      payload.clientId === 'mostrador'
        ? null
        : clients.find((c) => c.id === payload.clientId) || null;

    const updatedInventoryItems = inventory
      .map((inv) => {
        const bought = payload.cart.find((c) => c.inventoryId === inv.id);
        return bought ? { ...inv, stock: Math.max(0, inv.stock - bought.qty) } : null;
      })
      .filter((x): x is InventoryItem => x !== null);

    setInventory((prev) =>
      prev.map((inv) => {
        const bought = payload.cart.find((c) => c.inventoryId === inv.id);
        return bought ? { ...inv, stock: Math.max(0, inv.stock - bought.qty) } : inv;
      })
    );
    runCloudSync(saveInventoryItemsToDb(updatedInventoryItems));

    const newNoteId = nextSequentialId(
      'NE',
      dispatches.map((d) => d.id),
      4,
      0
    );
    const newNote: DeliveryNote = {
      id: newNoteId,
      orderId: 'MOSTRADOR',
      clientId: client?.id || 'mostrador',
      clientName: client?.name || 'Cliente de Mostrador',
      clientRif: client?.rif || 'CONTADO',
      clientPhone: client?.phone || '',
      machinery: 'Venta Directa de Repuestos',
      technician: 'Mostrador / Almacén',
      date: `${entryDateStr}, ${entryTimeStr}`,
      paymentMethod: payload.paymentMethod,
      exchangeRate,
      totalUsd,
      paidPreviouslyUsd: 0,
      paidAtDispatchUsd: isCredit ? 0 : totalUsd,
      totalBs: totalUsd * exchangeRate,
      items: payload.cart.map((it) => ({ ...it })),
    };

    setDispatches((prev) => [newNote, ...prev]);
    runCloudSync(saveDeliveryNoteToDb(newNote));

    if (isCredit && client) {
      const updatedClient: Client = {
        ...client,
        balanceUsd: Number((client.balanceUsd + totalUsd).toFixed(2)),
      };
      setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient : c)));
      runCloudSync(saveClientToDb(updatedClient));
    } else {
      const movement: CashMovement = {
        id: `mov-${Date.now()}`,
        date: entryDateStr,
        time: entryTimeStr,
        concept: `Venta Mostrador ${newNote.id} (${newNote.clientName})`,
        method: payload.paymentMethod as NonCreditPaymentMethod,
        amountUsd: totalUsd,
      };
      setCashMovements((prev) => [movement, ...prev]);
      runCloudSync(saveCashMovementToDb(movement));
    }

    setPosDrawerOpen(false);
    setPrintableDoc({ kind: 'note', data: newNote });
    triggerStamp('VENDIDO', newNote.id, 'emerald');
    showToast(`Venta rápida completada → Nota ${newNote.id}`);
  };

  const handleSaveQuote = (payload: {
    editingId: string | null;
    clientId: string;
    machinery: string;
    notes: string;
    status: QuoteStatus;
    items: LineItem[];
  }) => {
    const client = clients.find((c) => c.id === payload.clientId);
    if (!client) return;

    if (payload.editingId) {
      const existing = quotes.find((q) => q.id === payload.editingId);
      if (existing) {
        const updated: Quote = {
          ...existing,
          clientId: client.id,
          clientName: client.name,
          clientPhone: client.phone,
          machinery: payload.machinery,
          notes: payload.notes,
          status: payload.status,
          items: payload.items,
        };
        setQuotes((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        runCloudSync(saveQuoteToDb(updated));
      }
      showToast(`Cotización ${payload.editingId} actualizada`);
    } else {
      const id = nextSequentialId(
        'COT',
        quotes.map((q) => q.id),
        3,
        0
      );
      const created: Quote = {
        id,
        clientId: client.id,
        clientName: client.name,
        clientPhone: client.phone,
        machinery: payload.machinery,
        date: getCurrentDateStr(),
        status: payload.status,
        notes: payload.notes,
        items: payload.items,
      };
      setQuotes((prev) => [created, ...prev]);
      runCloudSync(saveQuoteToDb(created));
      showToast(`Cotización ${created.id} creada`);
    }

    setQuoteDrawerOpen(false);
    setEditingQuote(null);
    playWorkshopSound('success', soundEnabled);
  };

  const handleDuplicateQuote = (quote: Quote) => {
    const id = nextSequentialId(
      'COT',
      quotes.map((q) => q.id),
      3,
      0
    );
    const duplicated: Quote = {
      ...quote,
      id,
      date: getCurrentDateStr(),
      status: 'Borrador',
      items: quote.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` })),
    };
    setQuotes((prev) => [duplicated, ...prev]);
    runCloudSync(saveQuoteToDb(duplicated));
    showToast(`Cotización duplicada como ${duplicated.id}`);
  };

  const handleDeleteQuote = (quote: Quote) => {
    setConfirmState({
      title: `Eliminar cotización ${quote.id}`,
      description: `Se eliminará la cotización de ${quote.clientName}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      tone: 'danger',
      onConfirm: () => {
        setQuotes((prev) => prev.filter((q) => q.id !== quote.id));
        runCloudSync(deleteQuoteFromDb(quote.id));
        showToast(`Cotización ${quote.id} eliminada`);
      },
    });
  };

  const handleConfirmApproveQuote = (payload: {
    quote: Quote;
    technician: string;
    depositUsd: number;
    method: NonCreditPaymentMethod;
    depositDateIso?: string;
  }) => {
    const existingOrderIds = [
      ...orders.map((o) => o.id),
      ...dispatches.map((d) => d.orderId),
    ];
    const newOrderId = nextSequentialId('OT', existingOrderIds, 3, 100);
    const depositDateStr = isoDateToDisplayDate(payload.depositDateIso);

    const newOrder: WorkshopOrder = {
      id: newOrderId,
      quoteId: payload.quote.id,
      clientId: payload.quote.clientId,
      clientName: payload.quote.clientName,
      clientPhone: payload.quote.clientPhone,
      machinery: payload.quote.machinery,
      technician: payload.technician || 'Sin asignar',
      date: getCurrentDateStr(),
      status: 'Recibido',
      notes: payload.quote.notes,
      items: payload.quote.items.map((it) => ({ ...it })),
      deposits:
        payload.depositUsd > 0
          ? [
              {
                id: `dep-${Date.now()}`,
                date: depositDateStr,
                amountUsd: payload.depositUsd,
                method: payload.method,
              },
            ]
          : [],
      internalConsumption: [],
      photos: { before: null, after: null },
    };

    const approvedQuote: Quote = { ...payload.quote, status: 'Aprobada' };
    const targetClient = clients.find((c) => c.id === payload.quote.clientId);
    const updatedClient =
      targetClient && payload.quote.machinery && !targetClient.equipmentHistory.includes(payload.quote.machinery)
        ? {
            ...targetClient,
            equipmentHistory: [...targetClient.equipmentHistory, payload.quote.machinery],
          }
        : null;

    setQuotes((prev) =>
      prev.map((q) => (q.id === payload.quote.id ? approvedQuote : q))
    );
    setOrders((prev) => [newOrder, ...prev]);
    if (updatedClient) {
      setClients((prev) => prev.map((c) => (c.id === updatedClient.id ? updatedClient : c)));
    }

    runCloudSync(
      (async () => {
        if (updatedClient) {
          await saveClientToDb(updatedClient);
        }
        await saveQuoteToDb(approvedQuote);
        await saveOrderToDb(newOrder);
      })()
    );

    if (payload.depositUsd > 0) {
      const movement: CashMovement = {
        id: `mov-${Date.now()}`,
        date: depositDateStr,
        time: getCurrentTimeStr(),
        concept: `Anticipo ${newOrderId} (${payload.quote.clientName})`,
        method: payload.method,
        amountUsd: payload.depositUsd,
      };
      setCashMovements((prev) => [movement, ...prev]);
      runCloudSync(saveCashMovementToDb(movement));
    }

    setQuoteToApprove(null);
    setActiveTab('taller');
    triggerStamp('APROBADO', `${newOrderId} • A TALLER`, 'emerald');
    showToast(`Cotización aprobada → Orden ${newOrderId} enviada a Taller`);
  };

  const handleAdvanceOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const nextStatus: WorkshopOrder['status'] =
        order.status === 'Recibido'
          ? 'En Proceso'
          : order.status === 'En Proceso'
          ? 'Listo para Despacho'
          : order.status;
      const updated: WorkshopOrder = { ...order, status: nextStatus };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Estado de orden ${orderId} actualizado`);
  };

  const handleRevertOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const prevStatus: WorkshopOrder['status'] =
        order.status === 'Listo para Despacho'
          ? 'En Proceso'
          : order.status === 'En Proceso'
          ? 'Recibido'
          : order.status;
      const updated: WorkshopOrder = { ...order, status: prevStatus };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
    playWorkshopSound('click', soundEnabled);
    showToast(`Orden ${orderId} devuelta a la etapa anterior`);
  };

  const handleUpdateOrderTechnician = (orderId: string, tech: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const updated = { ...order, technician: tech };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
    showToast(`Técnico asignado: ${tech}`);
  };

  const handleAddOrderExtra = (orderId: string, item: LineItem) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const updated = { ...order, items: [...order.items, item] };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
    playWorkshopSound('success', soundEnabled);
    showToast(`Extra agregado a ${orderId}`);
  };

  const handleRemoveOrderItem = (orderId: string, itemId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order && order.items.length > 1) {
      const updated = { ...order, items: order.items.filter((it) => it.id !== itemId) };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
  };

  const handleAddOrderDeposit = (
    orderId: string,
    amountUsd: number,
    method: NonCreditPaymentMethod,
    dateIso?: string
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const depositDateStr = isoDateToDisplayDate(dateIso);
    const updatedOrder: WorkshopOrder = {
      ...order,
      deposits: [
        ...order.deposits,
        { id: `dep-${Date.now()}`, date: depositDateStr, amountUsd, method },
      ],
    };
    const movement: CashMovement = {
      id: `mov-${Date.now()}`,
      date: depositDateStr,
      time: getCurrentTimeStr(),
      concept: `Abono ${orderId} (${order.clientName})`,
      method,
      amountUsd,
    };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
    setCashMovements((prev) => [movement, ...prev]);
    runCloudSync(saveOrderToDb(updatedOrder));
    runCloudSync(saveCashMovementToDb(movement));
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Abono de ${formatUsd(amountUsd)} registrado en ${orderId}`);
  };

  const handleSetOrderPhoto = (
    orderId: string,
    type: 'before' | 'after',
    dataUrl: string | null
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const updated: WorkshopOrder = {
        ...order,
        photos: { ...order.photos, [type]: dataUrl },
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated));
    }
    showToast(
      dataUrl
        ? `Foto "${type === 'before' ? 'Antes' : 'Después'}" guardada`
        : 'Foto eliminada'
    );
  };

  const handleAddConsumption = (orderId: string, partId: string, qty: number) => {
    const part = inventory.find((i) => i.id === partId);
    const order = orders.find((o) => o.id === orderId);
    if (!part || !order) return;
    if (part.stock < qty) {
      showToast(`Stock insuficiente de ${part.name} (disponible: ${part.stock})`, 'error');
      return;
    }
    const updatedPart: InventoryItem = { ...part, stock: part.stock - qty };
    const updatedOrder: WorkshopOrder = {
      ...order,
      internalConsumption: [
        ...order.internalConsumption,
        {
          id: `ic-${Date.now()}`,
          inventoryId: part.id,
          name: part.name,
          qty,
          costUsd: part.costUsd,
        },
      ],
    };
    setInventory((prev) => prev.map((i) => (i.id === part.id ? updatedPart : i)));
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
    runCloudSync(saveInventoryItemToDb(updatedPart));
    runCloudSync(saveOrderToDb(updatedOrder));
    playWorkshopSound('success', soundEnabled);
    showToast(`Descontado ${qty}x ${part.name} del almacén`);
  };

  const handleRemoveConsumption = (orderId: string, entry: InternalConsumption) => {
    const part = inventory.find((i) => i.id === entry.inventoryId);
    const order = orders.find((o) => o.id === orderId);
    if (part) {
      const updatedPart: InventoryItem = { ...part, stock: part.stock + entry.qty };
      setInventory((prev) => prev.map((i) => (i.id === entry.inventoryId ? updatedPart : i)));
      runCloudSync(saveInventoryItemToDb(updatedPart));
    }
    if (order) {
      const updatedOrder: WorkshopOrder = {
        ...order,
        internalConsumption: order.internalConsumption.filter((c) => c.id !== entry.id),
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
      runCloudSync(saveOrderToDb(updatedOrder));
    }
    showToast(`Devuelto ${entry.qty}x ${entry.name} al almacén`);
  };

  const handleDeleteOrder = (order: WorkshopOrder) => {
    setConfirmState({
      title: `Cancelar orden ${order.id}`,
      description:
        order.internalConsumption.length > 0
          ? `Se eliminará la orden de ${order.clientName} y se devolverán al almacén los materiales consumidos internamente.`
          : `Se eliminará la orden de ${order.clientName} del taller.`,
      confirmLabel: 'Eliminar orden',
      tone: 'danger',
      onConfirm: () => {
        if (order.internalConsumption.length > 0) {
          const restoredParts = inventory
            .map((inv) => {
              const restore = order.internalConsumption
                .filter((c) => c.inventoryId === inv.id)
                .reduce((s, c) => s + c.qty, 0);
              return restore > 0 ? { ...inv, stock: inv.stock + restore } : null;
            })
            .filter((x): x is InventoryItem => x !== null);
          setInventory((prev) =>
            prev.map((inv) => {
              const found = restoredParts.find((r) => r.id === inv.id);
              return found || inv;
            })
          );
          runCloudSync(saveInventoryItemsToDb(restoredParts));
        }
        setOrders((prev) => prev.filter((o) => o.id !== order.id));
        runCloudSync(deleteOrderFromDb(order.id));
        setSelectedOrderId(null);
        showToast(`Orden ${order.id} eliminada`);
      },
    });
  };

  const handleConfirmDispatch = (
    order: WorkshopOrder,
    method: PaymentMethod,
    dateIso?: string
  ) => {
    const totalUsd = calcItemsTotal(order.items);
    const paidPreviouslyUsd = calcDepositsTotal(order.deposits);
    const remainingUsd = Math.max(0, totalUsd - paidPreviouslyUsd);
    const client = clients.find((c) => c.id === order.clientId);
    const entryDateStr = isoDateToDisplayDate(dateIso);
    const entryTimeStr = getCurrentTimeStr();

    const partItems = order.items.filter((i) => i.type === 'part' && i.inventoryId);
    if (partItems.length > 0) {
      const updatedParts = inventory
        .map((inv) => {
          const used = partItems
            .filter((p) => p.inventoryId === inv.id)
            .reduce((s, p) => s + Number(p.qty || 0), 0);
          return used > 0 ? { ...inv, stock: Math.max(0, inv.stock - used) } : null;
        })
        .filter((x): x is InventoryItem => x !== null);
      setInventory((prev) =>
        prev.map((inv) => {
          const found = updatedParts.find((u) => u.id === inv.id);
          return found || inv;
        })
      );
      runCloudSync(saveInventoryItemsToDb(updatedParts));
    }

    const newNoteId = nextSequentialId(
      'NE',
      dispatches.map((d) => d.id),
      4,
      0
    );
    const newNote: DeliveryNote = {
      id: newNoteId,
      orderId: order.id,
      clientId: order.clientId,
      clientName: order.clientName,
      clientRif: client?.rif || 'N/A',
      clientPhone: order.clientPhone,
      machinery: order.machinery,
      technician: order.technician || 'Sin asignar',
      date: `${entryDateStr}, ${entryTimeStr}`,
      paymentMethod: method,
      exchangeRate,
      totalUsd,
      paidPreviouslyUsd,
      paidAtDispatchUsd: method === 'Crédito' ? 0 : remainingUsd,
      totalBs: totalUsd * exchangeRate,
      items: order.items.map((it) => ({ ...it })),
    };

    setDispatches((prev) => [newNote, ...prev]);
    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    runCloudSync(saveDeliveryNoteToDb(newNote));
    runCloudSync(deleteOrderFromDb(order.id));

    if (method === 'Crédito' && remainingUsd > 0 && client) {
      const updatedClient: Client = {
        ...client,
        balanceUsd: Number((client.balanceUsd + remainingUsd).toFixed(2)),
      };
      setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient : c)));
      runCloudSync(saveClientToDb(updatedClient));
    } else if (remainingUsd > 0) {
      const movement: CashMovement = {
        id: `mov-${Date.now()}`,
        date: entryDateStr,
        time: entryTimeStr,
        concept: `Despacho ${newNote.id} (${order.clientName})`,
        method: method as NonCreditPaymentMethod,
        amountUsd: remainingUsd,
      };
      setCashMovements((prev) => [movement, ...prev]);
      runCloudSync(saveCashMovementToDb(movement));
    }

    setOrderToDispatch(null);
    setDispatchTab('historial');
    setPrintableDoc({ kind: 'note', data: newNote });
    triggerStamp('DESPACHADO', newNote.id, 'amber');
    showToast(`Despacho completado → Nota ${newNote.id} emitida`);
  };

  const handleSavePart = (editingId: string | null, data: Omit<InventoryItem, 'id'>) => {
    if (editingId) {
      const updated: InventoryItem = { id: editingId, ...data };
      setInventory((prev) => prev.map((i) => (i.id === editingId ? updated : i)));
      runCloudSync(saveInventoryItemToDb(updated));
      showToast(`Repuesto ${data.sku} actualizado`);
    } else {
      const created: InventoryItem = { id: `inv-${Date.now()}`, ...data };
      setInventory((prev) => [created, ...prev]);
      runCloudSync(saveInventoryItemToDb(created));
      showToast(`Repuesto ${data.sku} agregado al almacén`);
    }
    setPartDrawerOpen(false);
    setEditingPart(null);
    playWorkshopSound('success', soundEnabled);
  };

  const handleConfirmRestock = (part: InventoryItem, addQty: number, newCostUsd: number) => {
    const updated: InventoryItem = { ...part, stock: part.stock + addQty, costUsd: newCostUsd };
    setInventory((prev) => prev.map((i) => (i.id === part.id ? updated : i)));
    runCloudSync(saveInventoryItemToDb(updated));
    setRestockPart(null);
    playWorkshopSound('success', soundEnabled);
    showToast(`+${addQty} uds agregadas a ${part.sku}`);
  };

  const handleSaveClient = (
    editingId: string | null,
    data: {
      name: string;
      rif: string;
      phone: string;
      equipmentHistory: string[];
      balanceUsd: number;
    }
  ) => {
    if (editingId) {
      const updated: Client = { id: editingId, ...data };
      setClients((prev) => prev.map((c) => (c.id === editingId ? updated : c)));
      runCloudSync(saveClientToDb(updated));
      showToast(`Cliente "${data.name}" actualizado`);
    } else {
      const created: Client = { id: `cli-${Date.now()}`, ...data };
      setClients((prev) => [created, ...prev]);
      runCloudSync(saveClientToDb(created));
      showToast(`Cliente "${data.name}" registrado`);
    }
    setClientDrawerOpen(false);
    setEditingClient(null);
    playWorkshopSound('success', soundEnabled);
  };

  const handleDeleteClient = (client: Client) => {
    const hasActiveOrders = orders.some((o) => o.clientId === client.id);
    if (hasActiveOrders) {
      showToast('No puedes eliminar un cliente con órdenes activas en taller', 'error');
      return;
    }
    setConfirmState({
      title: `Eliminar cliente`,
      description: `¿Deseas eliminar a "${client.name}" del directorio?`,
      confirmLabel: 'Eliminar cliente',
      tone: 'danger',
      onConfirm: () => {
        setClients((prev) => prev.filter((c) => c.id !== client.id));
        runCloudSync(deleteClientFromDb(client.id));
        showToast(`Cliente "${client.name}" eliminado`);
      },
    });
  };

  const handleRegisterPayment = (
    client: Client,
    amountUsd: number,
    method: NonCreditPaymentMethod,
    dateIso?: string
  ) => {
    const paymentDateStr = isoDateToDisplayDate(dateIso);
    const updatedClient: Client = {
      ...client,
      balanceUsd: Math.max(0, Number((client.balanceUsd - amountUsd).toFixed(2))),
    };
    const movement: CashMovement = {
      id: `mov-${Date.now()}`,
      date: paymentDateStr,
      time: getCurrentTimeStr(),
      concept: `Abono Cuenta (${client.name})`,
      method,
      amountUsd,
    };
    setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient : c)));
    setCashMovements((prev) => [movement, ...prev]);
    runCloudSync(saveClientToDb(updatedClient));
    runCloudSync(saveCashMovementToDb(movement));
    setClientForPayment(null);
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Abono de ${formatUsd(amountUsd)} aplicado a ${client.name}`);
  };

  // ==================== AUTH GUARD ====================

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#090b0f] flex items-center justify-center p-4 font-mono text-xs text-amber-400">
        Cargando sesión segura...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginScreen
        config={workshopConfig}
        sessionMessage={sessionMessage}
        onLogin={handleLogin}
      />
    );
  }

  // ==================== ORIGINAL COMMAND HEADER LAYOUT ====================

  return (
    <div
      onPointerDown={handleWorkshopClick}
      className="shop-floor-bg min-h-screen text-zinc-900 font-sans overflow-x-hidden pb-24 lg:pb-12"
    >
      {/* Click sparks layer */}
      <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden print:hidden">
        {clickSparks.map((spark) => (
          <div key={spark.id} style={{ left: spark.x, top: spark.y }} className="fixed">
            <span className="workshop-ring block w-6 h-6 rounded-full border-2 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.7)]" />
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <span
                key={angle}
                style={{ '--angle': `${angle}deg` } as React.CSSProperties}
                className="workshop-spark block absolute top-0 left-0 w-2 h-0.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]"
              />
            ))}
          </div>
        ))}
      </div>

      {/* Industrial stamped confirmation */}
      {stampEffect && (
        <div
          key={stampEffect.id}
          className="fixed inset-0 z-[95] pointer-events-none flex items-center justify-center p-4 print:hidden"
        >
          <div
            className={`stamp-enter px-7 py-4 rounded-xl border-4 border-double bg-zinc-950/90 backdrop-blur-xs shadow-2xl text-center ${
              stampEffect.color === 'emerald'
                ? 'border-emerald-400 text-emerald-400 shadow-emerald-950/60'
                : 'border-amber-400 text-amber-400 shadow-amber-950/60'
            }`}
          >
            <div className="font-mono text-2xl sm:text-4xl font-black tracking-[0.22em] uppercase">
              {stampEffect.label}
            </div>
            {stampEffect.sub && (
              <div className="font-mono text-xs sm:text-sm font-bold tracking-widest text-white/90 mt-1 border-t border-current/40 pt-1">
                {stampEffect.sub}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top anodized steel command bar */}
      <header className="sticky top-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl text-white border-b border-white/10 shadow-[0_10px_35px_rgba(0,0,0,0.28)] print:hidden">
        <div className="hazard-stripe h-[3px] w-full" />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
          {/* Identity plate */}
          <div
            onClick={() => setActiveTab('inicio')}
            className="flex items-center gap-3 cursor-pointer shrink-0 group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-[0_6px_18px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.45)] group-hover:scale-105 transition-transform">
              <Hammer className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-950 stroke-[2.5]" />
            </div>
            <div className="leading-tight">
              <span className="font-black text-sm sm:text-base tracking-tight uppercase text-white block">
                {workshopConfig.name}
              </span>
              <span className="font-mono text-[10px] text-amber-400/90 uppercase tracking-[0.14em] block">
                {workshopConfig.subtitle}
              </span>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => {
                setSoundEnabled((prev) => {
                  const next = !prev;
                  if (next) playWorkshopSound('success', true);
                  return next;
                });
              }}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-amber-400'
                  : 'bg-white/[0.02] hover:bg-white/[0.07] border-white/5 text-zinc-500'
              }`}
              title={soundEnabled ? 'Silenciar sonidos de taller' : 'Activar sonidos de taller'}
              aria-label="Alternar sonido"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setConfigDrawerOpen(true)}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 hover:text-amber-400 transition-colors cursor-pointer"
              title="Configuración del Taller, Técnicos y Respaldo"
              aria-label="Configuración del Taller"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCashDrawerOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Cierre de Caja y Gastos"
            >
              <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold tracking-wide uppercase">Caja</span>
            </button>

            <button
              type="button"
              onClick={() => setRateDrawerOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/25 text-amber-300 flex items-center gap-2 transition-colors cursor-pointer"
              title="Gestor de Tasa Oficial BCV y Calculadora"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  bcvStatus === 'connected'
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]'
                    : bcvStatus === 'loading' || isSyncingBcv
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-orange-500'
                }`}
              />
              <span className="font-mono text-[11px] sm:text-xs font-bold tabular-nums">
                BCV {exchangeRate.toFixed(2)}
              </span>
            </button>

            <div className="flex items-center rounded-xl bg-white/[0.05] border border-white/10 overflow-hidden">
              <span className="px-2.5 py-1.5 font-mono text-[11px] font-bold text-amber-400 flex items-center gap-1 border-r border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline uppercase">{workshopConfig.adminUser || 'ADMIN'}</span>
              </span>
              <button
                type="button"
                onClick={() => handleLogout()}
                className="px-2.5 py-1.5 hover:bg-red-500/20 text-zinc-300 hover:text-red-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="Cerrar Sesión"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold uppercase">Salir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2 (Desktop): Navigation bar */}
        <div className="hidden lg:block bg-black/35 border-t border-white/[0.06]">
          <nav className="max-w-7xl mx-auto px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold tracking-wide flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'btn-machined-gold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-md font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-zinc-950/85 text-amber-300'
                          : 'bg-white/10 text-amber-300 border border-white/10'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 right-4 z-[80] max-w-sm print:hidden">
          <div
            className={`px-4 py-3 rounded-xl shadow-[0_18px_40px_rgba(0,0,0,0.35)] border backdrop-blur-md flex items-center gap-2.5 text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-zinc-950/95 text-red-200 border-red-500/40'
                : 'bg-zinc-950/95 text-white border-amber-500/40'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 print:hidden">
        <div key={activeTab} className="view-enter">
          {activeTab === 'inicio' && (
            <DashboardView
              config={workshopConfig}
              exchangeRate={exchangeRate}
              kpis={kpis}
              orders={orders}
              dispatchesCount={dispatches.length}
              cashSummaryByMethod={cashSummaryByMethod}
              onNavigate={(tab, dTab) => {
                setActiveTab(tab);
                if (dTab) setDispatchTab(dTab);
              }}
              onOpenNewQuote={() => {
                setEditingQuote(null);
                setQuoteDrawerOpen(true);
              }}
              onOpenNewPart={() => {
                setEditingPart(null);
                setPartDrawerOpen(true);
              }}
              onOpenPos={() => setPosDrawerOpen(true)}
              onOpenCash={() => setCashDrawerOpen(true)}
              onRestock={(item) => setRestockPart(item)}
              onOpenOrder={(id) => setSelectedOrderId(id)}
            />
          )}

          {activeTab === 'cotizaciones' && (
            <QuotesView
              quotes={quotes}
              config={workshopConfig}
              exchangeRate={exchangeRate}
              onNewQuote={() => {
                setEditingQuote(null);
                setQuoteDrawerOpen(true);
              }}
              onEditQuote={(q) => {
                setEditingQuote(q);
                setQuoteDrawerOpen(true);
              }}
              onDuplicateQuote={handleDuplicateQuote}
              onDeleteQuote={handleDeleteQuote}
              onApproveQuote={(q) => setQuoteToApprove(q)}
              onPrintQuote={(q) => setPrintableDoc({ kind: 'quote', data: q })}
              onCopyText={handleCopyText}
            />
          )}

          {activeTab === 'taller' && (
            <WorkshopView
              orders={orders}
              config={workshopConfig}
              onOpenOrder={(id) => setSelectedOrderId(id)}
              onAdvanceOrder={handleAdvanceOrder}
              onRevertOrder={handleRevertOrder}
              onGoToDispatch={() => {
                setActiveTab('despacho');
                setDispatchTab('pendientes');
              }}
            />
          )}

          {activeTab === 'despacho' && (
            <DispatchView
              tab={dispatchTab}
              onTabChange={setDispatchTab}
              orders={orders}
              dispatches={dispatches}
              config={workshopConfig}
              onStartDispatch={(o) => setOrderToDispatch(o)}
              onViewNote={(n) => setPrintableDoc({ kind: 'note', data: n })}
              onCopyText={handleCopyText}
            />
          )}

          {activeTab === 'inventario' && (
            <InventoryView
              inventory={inventory}
              exchangeRate={exchangeRate}
              onNewPart={() => {
                setEditingPart(null);
                setPartDrawerOpen(true);
              }}
              onEditPart={(item) => {
                setEditingPart(item);
                setPartDrawerOpen(true);
              }}
              onRestock={(item) => setRestockPart(item)}
              onOpenPos={() => setPosDrawerOpen(true)}
            />
          )}

          {activeTab === 'clientes' && (
            <ClientsView
              clients={clients}
              config={workshopConfig}
              exchangeRate={exchangeRate}
              onNewClient={() => {
                setEditingClient(null);
                setClientDrawerOpen(true);
              }}
              onEditClient={(c) => {
                setEditingClient(c);
                setClientDrawerOpen(true);
              }}
              onDeleteClient={handleDeleteClient}
              onRegisterPayment={(c) => setClientForPayment(c)}
              onViewHistory={(c) => setHistoryClient(c)}
              onCopyText={handleCopyText}
            />
          )}
        </div>
      </main>

      {/* Mobile bottom dock */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-6 shadow-[0_-10px_30px_rgba(0,0,0,0.35)] print:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                isActive ? 'text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Confirmation Modal */}
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Drawers */}
      <RateDrawer
        isOpen={rateDrawerOpen}
        onClose={() => setRateDrawerOpen(false)}
        exchangeRate={exchangeRate}
        bcvStatus={bcvStatus}
        bcvUpdatedAt={bcvUpdatedAt}
        isSyncing={isSyncingBcv}
        onSync={() => fetchBcvRate(false)}
        onSaveManual={handleSaveManualRate}
      />

      <CashDrawer
        isOpen={cashDrawerOpen}
        onClose={() => setCashDrawerOpen(false)}
        exchangeRate={exchangeRate}
        cashMovements={cashMovements}
        cashExpenses={cashExpenses}
        cashSummaryByMethod={cashSummaryByMethod}
        dailyCashInUsd={kpis.dailyCashInUsd}
        dailyExpensesUsd={kpis.dailyExpensesUsd}
        dailyNetCashUsd={kpis.dailyNetCashUsd}
        onAddExpense={handleAddExpense}
        onDeleteExpense={handleDeleteExpense}
        onResetDay={handleResetCashDay}
      />

      <ConfigDrawer
        isOpen={configDrawerOpen}
        onClose={() => setConfigDrawerOpen(false)}
        config={workshopConfig}
        onSave={handleSaveConfig}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      <PosDrawer
        isOpen={posDrawerOpen}
        onClose={() => setPosDrawerOpen(false)}
        clients={clients}
        inventory={inventory}
        exchangeRate={exchangeRate}
        onConfirmSale={handleConfirmPosSale}
        onNotify={showToast}
      />

      <QuoteFormDrawer
        isOpen={quoteDrawerOpen}
        editingQuote={editingQuote}
        clients={clients}
        inventory={inventory}
        exchangeRate={exchangeRate}
        onClose={() => {
          setQuoteDrawerOpen(false);
          setEditingQuote(null);
        }}
        onSave={handleSaveQuote}
        onNotify={showToast}
      />

      <ApproveQuoteDrawer
        quote={quoteToApprove}
        config={workshopConfig}
        onClose={() => setQuoteToApprove(null)}
        onConfirm={handleConfirmApproveQuote}
      />

      <OrderDetailDrawer
        order={selectedOrder}
        config={workshopConfig}
        inventory={inventory}
        onClose={() => setSelectedOrderId(null)}
        onUpdateTechnician={handleUpdateOrderTechnician}
        onAddExtra={handleAddOrderExtra}
        onRemoveItem={handleRemoveOrderItem}
        onAddDeposit={handleAddOrderDeposit}
        onSetPhoto={handleSetOrderPhoto}
        onAddConsumption={handleAddConsumption}
        onRemoveConsumption={handleRemoveConsumption}
        onDeleteOrder={handleDeleteOrder}
        onNotify={showToast}
      />

      <DispatchDrawer
        order={orderToDispatch}
        inventory={inventory}
        exchangeRate={exchangeRate}
        onClose={() => setOrderToDispatch(null)}
        onConfirm={handleConfirmDispatch}
      />

      <PrintableDocumentDrawer
        doc={printableDoc}
        config={workshopConfig}
        exchangeRate={exchangeRate}
        onClose={() => setPrintableDoc(null)}
        onCopyText={handleCopyText}
      />

      <PartDrawer
        isOpen={partDrawerOpen}
        editingPart={editingPart}
        onClose={() => {
          setPartDrawerOpen(false);
          setEditingPart(null);
        }}
        onSave={handleSavePart}
      />

      <RestockDrawer
        part={restockPart}
        onClose={() => setRestockPart(null)}
        onConfirm={handleConfirmRestock}
      />

      <ClientFormDrawer
        isOpen={clientDrawerOpen}
        editingClient={editingClient}
        onClose={() => {
          setClientDrawerOpen(false);
          setEditingClient(null);
        }}
        onSave={handleSaveClient}
      />

      <ClientPaymentDrawer
        client={clientForPayment}
        onClose={() => setClientForPayment(null)}
        onConfirm={handleRegisterPayment}
      />

      <ClientHistoryDrawer
        client={historyClient}
        quotes={quotes}
        orders={orders}
        dispatches={dispatches}
        onClose={() => setHistoryClient(null)}
        onOpenOrder={(id) => setSelectedOrderId(id)}
        onViewNote={(n) => setPrintableDoc({ kind: 'note', data: n })}
        onPrintQuote={(q) => setPrintableDoc({ kind: 'quote', data: q })}
      />
    </div>
  );
}
