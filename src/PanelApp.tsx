import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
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
import { ClientHistoryDrawer } from './components/drawers/ClientHistoryDrawer';
import { OrderDetailDrawer } from './components/drawers/OrderDetailDrawer';
import { PosDrawer } from './components/drawers/PosDrawer';
import type { PrintableDoc } from './components/drawers/PrintableDocumentDrawer';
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
import { useBcvRate } from './hooks/useBcvRate';
import { usePersistentState } from './hooks/usePersistentState';
import type {
  AuditLogEntry,
  CashClosure,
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
  UserRole,
  UserRoleEntry,
  WorkshopBackup,
  WorkshopConfig,
  WorkshopOrder,
} from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  addOrderDepositAtomic,
  approveQuoteAtomic,
  closeCashDayAtomic,
  confirmDispatchAtomic,
  confirmPosSaleAtomic,
  deleteCashExpenseFromDb,
  deleteClientFromDb,
  deleteOrderFromDb,
  deleteOrderPhotoFromStorage,
  deleteQuoteFromDb,
  fetchAllWorkshopData,
  fetchAuditLogs,
  fetchCurrentUserRole,
  fetchUserRoles,
  formatSupabaseError,
  getNextDocIdFromDb,
  isPhase1SchemaReady,
  logAuditEvent,
  registerClientPaymentAtomic,
  saveCashExpenseToDb,
  saveCashMovementToDb,
  saveClientToDb,
  saveConfigToDb,
  saveDeliveryNoteToDb,
  saveInventoryItemsToDb,
  saveInventoryItemToDb,
  saveOrderToDb,
  saveQuoteToDb,
  subscribeToWorkshopRealtime,
  syncAllDataToDb,
  updateUserRoleInDb,
  uploadOrderPhotoToStorage,
} from './services/supabaseSync';

const CashDrawer = lazy(() =>
  import('./components/drawers/CashDrawer').then((m) => ({ default: m.CashDrawer }))
);
const ConfigDrawer = lazy(() =>
  import('./components/drawers/ConfigDrawer').then((m) => ({ default: m.ConfigDrawer }))
);
const PrintableDocumentDrawer = lazy(() =>
  import('./components/drawers/PrintableDocumentDrawer').then((m) => ({
    default: m.PrintableDocumentDrawer,
  }))
);
const ReportsDrawer = lazy(() =>
  import('./components/drawers/ReportsDrawer').then((m) => ({ default: m.ReportsDrawer }))
);
import {
  calcDepositsTotal,
  calcItemsTotal,
  formatUsd,
  getCurrentDateStr,
  getCurrentTimeStr,
  getTodayIsoDate,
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
  const [cashClosures, setCashClosures] = usePersistentState<CashClosure[]>(
    'gc_cash_closures',
    []
  );

  // Phase 2 RBAC & Audit state
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [phase2Ready, setPhase2Ready] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleEntry[]>([]);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);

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
  const [reportsDrawerOpen, setReportsDrawerOpen] = useState(false);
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

  // Live BCV rate sync (extracted hook)
  const {
    bcvStatus,
    bcvUpdatedAt,
    isSyncingBcv,
    fetchBcvRate,
    markManualRate,
    restoreStatusSnapshot,
  } = useBcvRate({
    isAuthenticated,
    soundEnabled,
    setExchangeRate,
    showToast,
  });

  const canManageConfig = userRole === 'admin';
  const canAccessCash = userRole === 'admin' || userRole === 'caja';
  const canViewReports = userRole === 'admin' || userRole === 'caja';

  const [isCheckingSession, setIsCheckingSession] = useState(isSupabaseConfigured);

  const runCloudSync = useCallback(
    (task: Promise<void>, rollback?: () => void) => {
      if (!isSupabaseConfigured) return;
      task.catch((err) => {
        if (rollback) {
          rollback();
        }
        console.error('[Supabase sync error]', err);
        showToast(
          rollback
            ? `Supabase (cambio revertido): ${formatSupabaseError(err)}`
            : `Supabase: ${formatSupabaseError(err)}`,
          'error'
        );
      });
    },
    [showToast]
  );

  const loadAuditAndRoles = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsLoadingAudit(true);
    try {
      const [logs, roles] = await Promise.all([fetchAuditLogs(100), fetchUserRoles()]);
      setAuditLogs(logs);
      setUserRoles(roles);
    } catch (err) {
      console.warn('[audit/roles load error]', err);
    } finally {
      setIsLoadingAudit(false);
    }
  }, []);

  const hydrateFromSupabase = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!isSupabaseConfigured || !supabase) return;
      const silent = Boolean(options?.silent);
      try {
        const [data, roleInfo] = await Promise.all([
          fetchAllWorkshopData(),
          fetchCurrentUserRole(),
        ]);
        setWorkshopConfig(data.workshopConfig);
        setExchangeRate(data.exchangeRate);
        setInventory(data.inventory);
        setClients(data.clients);
        setQuotes(data.quotes);
        setOrders(data.orders);
        setDispatches(data.dispatches);
        setCashMovements(data.cashMovements);
        setCashExpenses(data.cashExpenses);
        setCashClosures(data.cashClosures);
        setUserRole(roleInfo.role);
        setPhase2Ready(roleInfo.phase2Ready);
        if (!silent && data.phase1Ready === false) {
          showToast(
            'Ejecuta supabase/migrations/20261228_phase1_integrity.sql en Supabase para activar cierres seguros y transacciones atómicas.',
            'error'
          );
        }
      } catch (err) {
        console.error('[Supabase load error]', err);
        if (!silent) {
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        }
      }
    },
    [
      setWorkshopConfig,
      setExchangeRate,
      setInventory,
      setClients,
      setQuotes,
      setOrders,
      setDispatches,
      setCashMovements,
      setCashExpenses,
      setCashClosures,
      showToast,
    ]
  );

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

  // Real-time multi-device sync via Supabase Realtime
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured || !supabase) return;
    return subscribeToWorkshopRealtime(() => {
      void hydrateFromSupabase({ silent: true });
    });
  }, [isAuthenticated, hydrateFromSupabase]);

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
    const prevRate = exchangeRate;
    const prevStatus = bcvStatus;
    const prevUpdatedAt = bcvUpdatedAt;
    setExchangeRate(rate);
    markManualRate();
    setRateDrawerOpen(false);
    runCloudSync(saveConfigToDb(workshopConfig, rate), () => {
      setExchangeRate(prevRate);
      restoreStatusSnapshot(prevStatus, prevUpdatedAt);
    });
    playWorkshopSound('success', soundEnabled);
    showToast(`Tasa actualizada manualmente a ${rate.toFixed(2)} Bs/$`);
  };

  const handleSaveConfig = (next: WorkshopConfig) => {
    if (!canManageConfig) {
      showToast('Solo un administrador puede modificar la configuración del taller.', 'error');
      return;
    }
    const prevConfig = workshopConfig;
    setWorkshopConfig(next);
    setConfigDrawerOpen(false);
    runCloudSync(saveConfigToDb(next, exchangeRate), () => {
      setWorkshopConfig(prevConfig);
    });
    void logAuditEvent({
      action: 'Configuración actualizada',
      entityType: 'workshop_config',
      entityId: 'main',
    });
    playWorkshopSound('success', soundEnabled);
    showToast('Datos del taller y técnicos actualizados');
  };

  const handleUpdateUserRole = (userId: string, email: string, role: UserRole) => {
    if (!canManageConfig) {
      showToast('Solo un administrador puede cambiar roles.', 'error');
      return;
    }
    const prevRoles = userRoles;
    setUserRoles((prev) => prev.map((r) => (r.userId === userId ? { ...r, role } : r)));
    runCloudSync(
      (async () => {
        await updateUserRoleInDb(userId, role);
        await logAuditEvent({
          action: `Rol cambiado a ${role.toUpperCase()}`,
          entityType: 'user_roles',
          entityId: userId,
          details: { email, role },
        });
        await loadAuditAndRoles();
      })(),
      () => {
        setUserRoles(prevRoles);
      }
    );
    showToast(`Rol de ${email || 'usuario'} actualizado a ${role.toUpperCase()}`);
  };

  const handleExportBackup = () => {
    const backup: WorkshopBackup = {
      version: 2,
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
      cashClosures,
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
            const snapshot = {
              workshopConfig,
              exchangeRate,
              inventory,
              clients,
              quotes,
              orders,
              dispatches,
              cashMovements,
              cashExpenses,
              cashClosures,
            };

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
            const nextClosures = Array.isArray(parsed.cashClosures)
              ? parsed.cashClosures
              : cashClosures;

            setWorkshopConfig(nextConfig);
            setExchangeRate(nextRate);
            setInventory(nextInventory);
            setClients(nextClients);
            setQuotes(nextQuotes);
            setOrders(nextOrders);
            setDispatches(nextDispatches);
            setCashMovements(nextCashIn);
            setCashExpenses(nextCashOut);
            setCashClosures(nextClosures);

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
                cashClosures: nextClosures,
              }),
              () => {
                setWorkshopConfig(snapshot.workshopConfig);
                setExchangeRate(snapshot.exchangeRate);
                setInventory(snapshot.inventory);
                setClients(snapshot.clients);
                setQuotes(snapshot.quotes);
                setOrders(snapshot.orders);
                setDispatches(snapshot.dispatches);
                setCashMovements(snapshot.cashMovements);
                setCashExpenses(snapshot.cashExpenses);
                setCashClosures(snapshot.cashClosures);
              }
            );

            setConfigDrawerOpen(false);
            void logAuditEvent({
              action: 'Respaldo JSON restaurado',
              entityType: 'backup',
              details: {
                inventory: nextInventory.length,
                clients: nextClients.length,
                dispatches: nextDispatches.length,
              },
            });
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
    const prevExpenses = cashExpenses;
    const created: CashExpense = {
      id: `exp-${Date.now()}`,
      date: getCurrentDateStr(),
      entryDate: getTodayIsoDate(),
      time: getCurrentTimeStr(),
      exchangeRate,
      closureId: null,
      ...payload,
    };
    setCashExpenses((prev) => [created, ...prev]);
    runCloudSync(saveCashExpenseToDb(created), () => {
      setCashExpenses(prevExpenses);
    });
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
        const prevExpenses = cashExpenses;
        setCashExpenses((prev) => prev.filter((e) => e.id !== expense.id));
        runCloudSync(deleteCashExpenseFromDb(expense.id), () => {
          setCashExpenses(prevExpenses);
        });
        void logAuditEvent({
          action: 'Gasto de caja eliminado',
          entityType: 'cash_expenses',
          entityId: expense.id,
          details: { concept: expense.concept, amountUsd: expense.amountUsd },
        });
        showToast('Gasto eliminado de caja');
      },
    });
  };

  const handleResetCashDay = () => {
    setConfirmState({
      title: 'Archivar y cerrar jornada de caja',
      description:
        'Se generará un acta de cierre (CIE) con el resumen por método de pago y los movimientos quedarán archivados en la pestaña Cierres sin borrarse del historial. La caja abierta quedará en cero para el próximo turno.',
      confirmLabel: 'Archivar y cerrar',
      tone: 'primary',
      onConfirm: () => {
        if (isSupabaseConfigured) {
          if (!isPhase1SchemaReady()) {
            showToast(
              'Ejecuta supabase/migrations/20261228_phase1_integrity.sql en Supabase para cerrar caja sin borrar historial.',
              'error'
            );
            return;
          }
          void closeCashDayAtomic(exchangeRate)
            .then((closure) => {
              setCashClosures((prev) => [closure, ...prev]);
              setCashMovements([]);
              setCashExpenses([]);
              void logAuditEvent({
                action: 'Cierre de caja archivado',
                entityType: 'cash_closures',
                entityId: closure.id,
                details: { netUsd: closure.netUsd, movements: closure.movementsCount },
              });
              playWorkshopSound('success', soundEnabled);
              triggerStamp('CERRADO', closure.id, 'emerald');
              showToast(`Jornada archivada como ${closure.id}. Historial preservado.`);
            })
            .catch((err) => {
              console.error('[Supabase closeCashDay error]', err);
              showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
            });
          return;
        }

        // Local-only mode: still archive shift into cashClosures (non-destructive)
        const closureId = nextSequentialId(
          'CIE',
          cashClosures.map((c) => c.id),
          4,
          0
        );
        const totalInUsd = cashMovements.reduce((s, m) => s + Number(m.amountUsd || 0), 0);
        const totalOutUsd = cashExpenses.reduce((s, e) => s + Number(e.amountUsd || 0), 0);
        const localClosure: CashClosure = {
          id: closureId,
          closedAt: new Date().toISOString(),
          exchangeRate,
          totalInUsd,
          totalOutUsd,
          netUsd: totalInUsd - totalOutUsd,
          movementsCount: cashMovements.length,
          expensesCount: cashExpenses.length,
          breakdown: cashSummaryByMethod.filter((b) => b.inUsd > 0 || b.outUsd > 0),
          notes: '',
        };
        setCashClosures((prev) => [localClosure, ...prev]);
        setCashMovements([]);
        setCashExpenses([]);
        playWorkshopSound('success', soundEnabled);
        triggerStamp('CERRADO', localClosure.id, 'emerald');
        showToast(`Jornada archivada como ${localClosure.id}. Caja lista para el próximo turno.`);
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
    const entryDateIso = payload.dateIso || getTodayIsoDate();
    const entryDateStr = isoDateToDisplayDate(entryDateIso);
    const entryTimeStr = getCurrentTimeStr();
    const client =
      payload.clientId === 'mostrador'
        ? null
        : clients.find((c) => c.id === payload.clientId) || null;

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void confirmPosSaleAtomic({
        clientId: payload.clientId,
        paymentMethod: payload.paymentMethod,
        exchangeRate,
        totalUsd,
        entryDate: entryDateIso,
        dateDisplay: entryDateStr,
        timeStr: entryTimeStr,
        items: payload.cart.map((it) => ({ ...it })),
      })
        .then((res) => {
          if (res.inventory.length > 0) {
            setInventory((prev) =>
              prev.map((inv) => res.inventory.find((u) => u.id === inv.id) || inv)
            );
          }
          setDispatches((prev) => [res.note, ...prev]);
          if (res.client) {
            setClients((prev) => prev.map((c) => (c.id === res.client!.id ? res.client! : c)));
          }
          if (res.movement) {
            setCashMovements((prev) => [res.movement!, ...prev]);
          }
          setPosDrawerOpen(false);
          setPrintableDoc({ kind: 'note', data: res.note });
          triggerStamp('VENDIDO', res.note.id, 'emerald');
          showToast(`Venta rápida completada → Nota ${res.note.id}`);
        })
        .catch((err) => {
          console.error('[Supabase pos sale error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevInventory = inventory;
    const prevDispatches = dispatches;
    const prevClients = clients;
    const prevCashMovements = cashMovements;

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
      entryDate: entryDateIso,
      paymentMethod: payload.paymentMethod,
      exchangeRate,
      totalUsd,
      paidPreviouslyUsd: 0,
      paidAtDispatchUsd: isCredit ? 0 : totalUsd,
      totalBs: totalUsd * exchangeRate,
      items: payload.cart.map((it) => ({ ...it })),
    };
    setDispatches((prev) => [newNote, ...prev]);

    let updatedClient: Client | null = null;
    let movement: CashMovement | null = null;
    if (isCredit && client) {
      updatedClient = {
        ...client,
        balanceUsd: Number((client.balanceUsd + totalUsd).toFixed(2)),
      };
      setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient! : c)));
    } else {
      movement = {
        id: `mov-${Date.now()}`,
        date: entryDateStr,
        entryDate: entryDateIso,
        time: entryTimeStr,
        concept: `Venta Mostrador ${newNote.id} (${newNote.clientName})`,
        method: payload.paymentMethod as NonCreditPaymentMethod,
        amountUsd: totalUsd,
        clientId: client?.id || null,
        referenceId: newNote.id,
        exchangeRate,
        closureId: null,
      };
      setCashMovements((prev) => [movement!, ...prev]);
    }

    runCloudSync(
      (async () => {
        await saveInventoryItemsToDb(updatedInventoryItems);
        await saveDeliveryNoteToDb(newNote);
        if (updatedClient) await saveClientToDb(updatedClient);
        if (movement) await saveCashMovementToDb(movement);
      })(),
      () => {
        setInventory(prevInventory);
        setDispatches(prevDispatches);
        setClients(prevClients);
        setCashMovements(prevCashMovements);
      }
    );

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
        const prevQuotes = quotes;
        const updated: Quote = {
          ...existing,
          clientId: client.id,
          clientName: client.name,
          clientPhone: client.phone,
          machinery: payload.machinery,
          notes: payload.notes,
          status: payload.status,
          items: payload.items,
          exchangeRate: existing.exchangeRate ?? exchangeRate,
        };
        setQuotes((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        runCloudSync(saveQuoteToDb(updated), () => {
          setQuotes(prevQuotes);
        });
      }
      setQuoteDrawerOpen(false);
      setEditingQuote(null);
      playWorkshopSound('success', soundEnabled);
      showToast(`Cotización ${payload.editingId} actualizada`);
      return;
    }

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void getNextDocIdFromDb('COT')
        .then(async (id) => {
          const created: Quote = {
            id,
            clientId: client.id,
            clientName: client.name,
            clientPhone: client.phone,
            machinery: payload.machinery,
            date: getCurrentDateStr(),
            entryDate: getTodayIsoDate(),
            exchangeRate,
            status: payload.status,
            notes: payload.notes,
            items: payload.items,
          };
          await saveQuoteToDb(created);
          setQuotes((prev) => [created, ...prev]);
          setQuoteDrawerOpen(false);
          setEditingQuote(null);
          playWorkshopSound('success', soundEnabled);
          showToast(`Cotización ${created.id} creada`);
        })
        .catch((err) => {
          console.error('[Supabase create quote error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevQuotes = quotes;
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
      entryDate: getTodayIsoDate(),
      exchangeRate,
      status: payload.status,
      notes: payload.notes,
      items: payload.items,
    };
    setQuotes((prev) => [created, ...prev]);
    runCloudSync(saveQuoteToDb(created), () => {
      setQuotes(prevQuotes);
    });
    setQuoteDrawerOpen(false);
    setEditingQuote(null);
    playWorkshopSound('success', soundEnabled);
    showToast(`Cotización ${created.id} creada`);
  };

  const handleDuplicateQuote = (quote: Quote) => {
    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void getNextDocIdFromDb('COT')
        .then(async (id) => {
          const duplicated: Quote = {
            ...quote,
            id,
            date: getCurrentDateStr(),
            entryDate: getTodayIsoDate(),
            exchangeRate,
            status: 'Borrador',
            items: quote.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` })),
          };
          await saveQuoteToDb(duplicated);
          setQuotes((prev) => [duplicated, ...prev]);
          showToast(`Cotización duplicada como ${duplicated.id}`);
        })
        .catch((err) => {
          console.error('[Supabase duplicate quote error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevQuotes = quotes;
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
      entryDate: getTodayIsoDate(),
      exchangeRate,
      status: 'Borrador',
      items: quote.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` })),
    };
    setQuotes((prev) => [duplicated, ...prev]);
    runCloudSync(saveQuoteToDb(duplicated), () => {
      setQuotes(prevQuotes);
    });
    showToast(`Cotización duplicada como ${duplicated.id}`);
  };

  const handleDeleteQuote = (quote: Quote) => {
    setConfirmState({
      title: `Eliminar cotización ${quote.id}`,
      description: `Se eliminará la cotización de ${quote.clientName}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      tone: 'danger',
      onConfirm: () => {
        const prevQuotes = quotes;
        setQuotes((prev) => prev.filter((q) => q.id !== quote.id));
        runCloudSync(deleteQuoteFromDb(quote.id), () => {
          setQuotes(prevQuotes);
        });
        void logAuditEvent({
          action: 'Cotización eliminada',
          entityType: 'quotes',
          entityId: quote.id,
          details: { clientName: quote.clientName },
        });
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
    const orderEntryDate = getTodayIsoDate();
    const orderDateDisplay = getCurrentDateStr();
    const depositEntryDate = payload.depositDateIso || getTodayIsoDate();
    const depositDateStr = isoDateToDisplayDate(depositEntryDate);
    const entryTimeStr = getCurrentTimeStr();

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void approveQuoteAtomic({
        quoteId: payload.quote.id,
        technician: payload.technician || 'Sin asignar',
        depositUsd: payload.depositUsd,
        method: payload.method,
        exchangeRate,
        orderDateDisplay,
        orderEntryDate,
        depositDateDisplay: depositDateStr,
        depositEntryDate,
        timeStr: entryTimeStr,
      })
        .then((res) => {
          setQuotes((prev) => prev.map((q) => (q.id === res.quote.id ? res.quote : q)));
          setOrders((prev) => [res.order, ...prev]);
          if (res.client) {
            setClients((prev) => prev.map((c) => (c.id === res.client!.id ? res.client! : c)));
          }
          if (res.movement) {
            setCashMovements((prev) => [res.movement!, ...prev]);
          }
          setQuoteToApprove(null);
          setActiveTab('taller');
          triggerStamp('APROBADO', `${res.order.id} • A TALLER`, 'emerald');
          showToast(`Cotización aprobada → Orden ${res.order.id} enviada a Taller`);
        })
        .catch((err) => {
          console.error('[Supabase approve quote error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevQuotes = quotes;
    const prevOrders = orders;
    const prevClients = clients;
    const prevCashMovements = cashMovements;

    const existingOrderIds = [
      ...orders.map((o) => o.id),
      ...dispatches.map((d) => d.orderId),
    ];
    const newOrderId = nextSequentialId('OT', existingOrderIds, 3, 100);

    const newOrder: WorkshopOrder = {
      id: newOrderId,
      quoteId: payload.quote.id,
      clientId: payload.quote.clientId,
      clientName: payload.quote.clientName,
      clientPhone: payload.quote.clientPhone,
      machinery: payload.quote.machinery,
      technician: payload.technician || 'Sin asignar',
      date: orderDateDisplay,
      entryDate: orderEntryDate,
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

    const movement: CashMovement | null =
      payload.depositUsd > 0
        ? {
            id: `mov-${Date.now()}`,
            date: depositDateStr,
            entryDate: depositEntryDate,
            time: entryTimeStr,
            concept: `Anticipo ${newOrderId} (${payload.quote.clientName})`,
            method: payload.method,
            amountUsd: payload.depositUsd,
            clientId: payload.quote.clientId || null,
            referenceId: newOrderId,
            exchangeRate,
            closureId: null,
          }
        : null;
    if (movement) {
      setCashMovements((prev) => [movement, ...prev]);
    }

    runCloudSync(
      (async () => {
        if (updatedClient) await saveClientToDb(updatedClient);
        await saveQuoteToDb(approvedQuote);
        await saveOrderToDb(newOrder);
        if (movement) await saveCashMovementToDb(movement);
      })(),
      () => {
        setQuotes(prevQuotes);
        setOrders(prevOrders);
        setClients(prevClients);
        setCashMovements(prevCashMovements);
      }
    );

    setQuoteToApprove(null);
    setActiveTab('taller');
    triggerStamp('APROBADO', `${newOrderId} • A TALLER`, 'emerald');
    showToast(`Cotización aprobada → Orden ${newOrderId} enviada a Taller`);
  };

  const handleAdvanceOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const prevOrders = orders;
      const nextStatus: WorkshopOrder['status'] =
        order.status === 'Recibido'
          ? 'En Proceso'
          : order.status === 'En Proceso'
          ? 'Listo para Despacho'
          : order.status;
      const updated: WorkshopOrder = { ...order, status: nextStatus };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated), () => {
        setOrders(prevOrders);
      });
    }
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Estado de orden ${orderId} actualizado`);
  };

  const handleRevertOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const prevOrders = orders;
      const prevStatus: WorkshopOrder['status'] =
        order.status === 'Listo para Despacho'
          ? 'En Proceso'
          : order.status === 'En Proceso'
          ? 'Recibido'
          : order.status;
      const updated: WorkshopOrder = { ...order, status: prevStatus };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated), () => {
        setOrders(prevOrders);
      });
    }
    playWorkshopSound('click', soundEnabled);
    showToast(`Orden ${orderId} devuelta a la etapa anterior`);
  };

  const handleUpdateOrderTechnician = (orderId: string, tech: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const prevOrders = orders;
      const updated = { ...order, technician: tech };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated), () => {
        setOrders(prevOrders);
      });
    }
    showToast(`Técnico asignado: ${tech}`);
  };

  const handleAddOrderExtra = (orderId: string, item: LineItem) => {
    const order = orders.find((o) => o.id === orderId);
    if (order) {
      const prevOrders = orders;
      const updated = { ...order, items: [...order.items, item] };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated), () => {
        setOrders(prevOrders);
      });
    }
    playWorkshopSound('success', soundEnabled);
    showToast(`Extra agregado a ${orderId}`);
  };

  const handleRemoveOrderItem = (orderId: string, itemId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (order && order.items.length > 1) {
      const prevOrders = orders;
      const updated = { ...order, items: order.items.filter((it) => it.id !== itemId) };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      runCloudSync(saveOrderToDb(updated), () => {
        setOrders(prevOrders);
      });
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
    const entryDateIso = dateIso || getTodayIsoDate();
    const depositDateStr = isoDateToDisplayDate(entryDateIso);
    const entryTimeStr = getCurrentTimeStr();

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void addOrderDepositAtomic({
        orderId,
        amountUsd,
        method,
        exchangeRate,
        entryDate: entryDateIso,
        dateDisplay: depositDateStr,
        timeStr: entryTimeStr,
      })
        .then((res) => {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
          setCashMovements((prev) => [res.movement, ...prev]);
          playWorkshopSound('success', soundEnabled);
          triggerHaptic(18);
          showToast(`Abono de ${formatUsd(amountUsd)} registrado en ${orderId}`);
        })
        .catch((err) => {
          console.error('[Supabase order deposit error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevOrders = orders;
    const prevCashMovements = cashMovements;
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
      entryDate: entryDateIso,
      time: entryTimeStr,
      concept: `Abono ${orderId} (${order.clientName})`,
      method,
      amountUsd,
      clientId: order.clientId || null,
      referenceId: orderId,
      exchangeRate,
      closureId: null,
    };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
    setCashMovements((prev) => [movement, ...prev]);
    runCloudSync(
      (async () => {
        await saveOrderToDb(updatedOrder);
        await saveCashMovementToDb(movement);
      })(),
      () => {
        setOrders(prevOrders);
        setCashMovements(prevCashMovements);
      }
    );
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
      const prevOrders = orders;
      const optimistic: WorkshopOrder = {
        ...order,
        photos: { ...order.photos, [type]: dataUrl },
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? optimistic : o)));

      runCloudSync(
        (async () => {
          if (dataUrl) {
            const storedUrl = await uploadOrderPhotoToStorage(orderId, type, dataUrl);
            const finalOrder: WorkshopOrder = {
              ...order,
              photos: { ...order.photos, [type]: storedUrl },
            };
            if (storedUrl !== dataUrl) {
              setOrders((prev) => prev.map((o) => (o.id === orderId ? finalOrder : o)));
            }
            await saveOrderToDb(finalOrder);
          } else {
            await deleteOrderPhotoFromStorage(orderId, type);
            await saveOrderToDb(optimistic);
          }
        })(),
        () => {
          setOrders(prevOrders);
        }
      );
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
    const prevInventory = inventory;
    const prevOrders = orders;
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
    runCloudSync(
      (async () => {
        await saveInventoryItemToDb(updatedPart);
        await saveOrderToDb(updatedOrder);
      })(),
      () => {
        setInventory(prevInventory);
        setOrders(prevOrders);
      }
    );
    playWorkshopSound('success', soundEnabled);
    showToast(`Descontado ${qty}x ${part.name} del almacén`);
  };

  const handleRemoveConsumption = (orderId: string, entry: InternalConsumption) => {
    const part = inventory.find((i) => i.id === entry.inventoryId);
    const order = orders.find((o) => o.id === orderId);
    const prevInventory = inventory;
    const prevOrders = orders;
    let updatedPart: InventoryItem | null = null;
    let updatedOrder: WorkshopOrder | null = null;
    if (part) {
      updatedPart = { ...part, stock: part.stock + entry.qty };
      setInventory((prev) => prev.map((i) => (i.id === entry.inventoryId ? updatedPart! : i)));
    }
    if (order) {
      updatedOrder = {
        ...order,
        internalConsumption: order.internalConsumption.filter((c) => c.id !== entry.id),
      };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder! : o)));
    }
    runCloudSync(
      (async () => {
        if (updatedPart) await saveInventoryItemToDb(updatedPart);
        if (updatedOrder) await saveOrderToDb(updatedOrder);
      })(),
      () => {
        setInventory(prevInventory);
        setOrders(prevOrders);
      }
    );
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
        const prevInventory = inventory;
        const prevOrders = orders;
        const restoredParts =
          order.internalConsumption.length > 0
            ? inventory
                .map((inv) => {
                  const restore = order.internalConsumption
                    .filter((c) => c.inventoryId === inv.id)
                    .reduce((s, c) => s + c.qty, 0);
                  return restore > 0 ? { ...inv, stock: inv.stock + restore } : null;
                })
                .filter((x): x is InventoryItem => x !== null)
            : [];

        if (restoredParts.length > 0) {
          setInventory((prev) =>
            prev.map((inv) => {
              const found = restoredParts.find((r) => r.id === inv.id);
              return found || inv;
            })
          );
        }
        setOrders((prev) => prev.filter((o) => o.id !== order.id));
        runCloudSync(
          (async () => {
            if (restoredParts.length > 0) await saveInventoryItemsToDb(restoredParts);
            await deleteOrderFromDb(order.id);
          })(),
          () => {
            setInventory(prevInventory);
            setOrders(prevOrders);
          }
        );
        setSelectedOrderId(null);
        void logAuditEvent({
          action: 'Orden cancelada',
          entityType: 'workshop_orders',
          entityId: order.id,
          details: { clientName: order.clientName },
        });
        showToast(`Orden ${order.id} eliminada`);
      },
    });
  };

  const handleConfirmDispatch = (
    order: WorkshopOrder,
    method: PaymentMethod,
    dateIso?: string
  ) => {
    const entryDateIso = dateIso || getTodayIsoDate();
    const entryDateStr = isoDateToDisplayDate(entryDateIso);
    const entryTimeStr = getCurrentTimeStr();

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void confirmDispatchAtomic({
        orderId: order.id,
        paymentMethod: method,
        exchangeRate,
        entryDate: entryDateIso,
        dateDisplay: entryDateStr,
        timeStr: entryTimeStr,
      })
        .then((res) => {
          if (res.inventory.length > 0) {
            setInventory((prev) =>
              prev.map((inv) => res.inventory.find((u) => u.id === inv.id) || inv)
            );
          }
          setDispatches((prev) => [res.note, ...prev]);
          setOrders((prev) => prev.filter((o) => o.id !== order.id));
          if (res.client) {
            setClients((prev) => prev.map((c) => (c.id === res.client!.id ? res.client! : c)));
          }
          if (res.movement) {
            setCashMovements((prev) => [res.movement!, ...prev]);
          }
          setOrderToDispatch(null);
          setDispatchTab('historial');
          setPrintableDoc({ kind: 'note', data: res.note });
          triggerStamp('DESPACHADO', res.note.id, 'amber');
          showToast(`Despacho completado → Nota ${res.note.id} emitida`);
        })
        .catch((err) => {
          console.error('[Supabase dispatch error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevInventory = inventory;
    const prevDispatches = dispatches;
    const prevOrders = orders;
    const prevClients = clients;
    const prevCashMovements = cashMovements;

    const totalUsd = calcItemsTotal(order.items);
    const paidPreviouslyUsd = calcDepositsTotal(order.deposits);
    const remainingUsd = Math.max(0, totalUsd - paidPreviouslyUsd);
    const client = clients.find((c) => c.id === order.clientId);

    const partItems = order.items.filter((i) => i.type === 'part' && i.inventoryId);
    const updatedParts =
      partItems.length > 0
        ? inventory
            .map((inv) => {
              const used = partItems
                .filter((p) => p.inventoryId === inv.id)
                .reduce((s, p) => s + Number(p.qty || 0), 0);
              return used > 0 ? { ...inv, stock: Math.max(0, inv.stock - used) } : null;
            })
            .filter((x): x is InventoryItem => x !== null)
        : [];
    if (updatedParts.length > 0) {
      setInventory((prev) =>
        prev.map((inv) => {
          const found = updatedParts.find((u) => u.id === inv.id);
          return found || inv;
        })
      );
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
      entryDate: entryDateIso,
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

    let updatedClient: Client | null = null;
    let movement: CashMovement | null = null;
    if (method === 'Crédito' && remainingUsd > 0 && client) {
      updatedClient = {
        ...client,
        balanceUsd: Number((client.balanceUsd + remainingUsd).toFixed(2)),
      };
      setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient! : c)));
    } else if (remainingUsd > 0) {
      movement = {
        id: `mov-${Date.now()}`,
        date: entryDateStr,
        entryDate: entryDateIso,
        time: entryTimeStr,
        concept: `Despacho ${newNote.id} (${order.clientName})`,
        method: method as NonCreditPaymentMethod,
        amountUsd: remainingUsd,
        clientId: order.clientId || null,
        referenceId: newNote.id,
        exchangeRate,
        closureId: null,
      };
      setCashMovements((prev) => [movement!, ...prev]);
    }

    runCloudSync(
      (async () => {
        if (updatedParts.length > 0) await saveInventoryItemsToDb(updatedParts);
        await saveDeliveryNoteToDb(newNote);
        await deleteOrderFromDb(order.id);
        if (updatedClient) await saveClientToDb(updatedClient);
        if (movement) await saveCashMovementToDb(movement);
      })(),
      () => {
        setInventory(prevInventory);
        setDispatches(prevDispatches);
        setOrders(prevOrders);
        setClients(prevClients);
        setCashMovements(prevCashMovements);
      }
    );

    setOrderToDispatch(null);
    setDispatchTab('historial');
    setPrintableDoc({ kind: 'note', data: newNote });
    triggerStamp('DESPACHADO', newNote.id, 'amber');
    showToast(`Despacho completado → Nota ${newNote.id} emitida`);
  };

  const handleSavePart = (editingId: string | null, data: Omit<InventoryItem, 'id'>) => {
    const prevInventory = inventory;
    if (editingId) {
      const prevPart = inventory.find((i) => i.id === editingId);
      const updated: InventoryItem = { id: editingId, ...data };
      setInventory((prev) => prev.map((i) => (i.id === editingId ? updated : i)));
      runCloudSync(saveInventoryItemToDb(updated), () => {
        setInventory(prevInventory);
      });
      if (prevPart && prevPart.priceUsd !== data.priceUsd) {
        void logAuditEvent({
          action: 'Precio de repuesto modificado',
          entityType: 'inventory_items',
          entityId: editingId,
          details: { sku: data.sku, before: prevPart.priceUsd, after: data.priceUsd },
        });
      }
      showToast(`Repuesto ${data.sku} actualizado`);
    } else {
      const created: InventoryItem = { id: `inv-${Date.now()}`, ...data };
      setInventory((prev) => [created, ...prev]);
      runCloudSync(saveInventoryItemToDb(created), () => {
        setInventory(prevInventory);
      });
      showToast(`Repuesto ${data.sku} agregado al almacén`);
    }
    setPartDrawerOpen(false);
    setEditingPart(null);
    playWorkshopSound('success', soundEnabled);
  };

  const handleConfirmRestock = (part: InventoryItem, addQty: number, newCostUsd: number) => {
    const prevInventory = inventory;
    const updated: InventoryItem = { ...part, stock: part.stock + addQty, costUsd: newCostUsd };
    setInventory((prev) => prev.map((i) => (i.id === part.id ? updated : i)));
    runCloudSync(saveInventoryItemToDb(updated), () => {
      setInventory(prevInventory);
    });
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
    const prevClients = clients;
    if (editingId) {
      const updated: Client = { id: editingId, ...data };
      setClients((prev) => prev.map((c) => (c.id === editingId ? updated : c)));
      runCloudSync(saveClientToDb(updated), () => {
        setClients(prevClients);
      });
      showToast(`Cliente "${data.name}" actualizado`);
    } else {
      const created: Client = { id: `cli-${Date.now()}`, ...data };
      setClients((prev) => [created, ...prev]);
      runCloudSync(saveClientToDb(created), () => {
        setClients(prevClients);
      });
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
        const prevClients = clients;
        setClients((prev) => prev.filter((c) => c.id !== client.id));
        runCloudSync(deleteClientFromDb(client.id), () => {
          setClients(prevClients);
        });
        void logAuditEvent({
          action: 'Cliente eliminado',
          entityType: 'clients',
          entityId: client.id,
          details: { name: client.name, balanceUsd: client.balanceUsd },
        });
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
    const entryDateIso = dateIso || getTodayIsoDate();
    const paymentDateStr = isoDateToDisplayDate(entryDateIso);
    const entryTimeStr = getCurrentTimeStr();

    if (isSupabaseConfigured && isPhase1SchemaReady()) {
      void registerClientPaymentAtomic({
        clientId: client.id,
        amountUsd,
        method,
        exchangeRate,
        entryDate: entryDateIso,
        dateDisplay: paymentDateStr,
        timeStr: entryTimeStr,
      })
        .then((res) => {
          setClients((prev) => prev.map((c) => (c.id === res.client.id ? res.client : c)));
          setCashMovements((prev) => [res.movement, ...prev]);
          setClientForPayment(null);
          playWorkshopSound('success', soundEnabled);
          triggerHaptic(18);
          showToast(`Abono de ${formatUsd(amountUsd)} aplicado a ${client.name}`);
        })
        .catch((err) => {
          console.error('[Supabase register payment error]', err);
          showToast(`Supabase: ${formatSupabaseError(err)}`, 'error');
        });
      return;
    }

    const prevClients = clients;
    const prevCashMovements = cashMovements;
    const updatedClient: Client = {
      ...client,
      balanceUsd: Math.max(0, Number((client.balanceUsd - amountUsd).toFixed(2))),
    };
    const movement: CashMovement = {
      id: `mov-${Date.now()}`,
      date: paymentDateStr,
      entryDate: entryDateIso,
      time: entryTimeStr,
      concept: `Abono Cuenta (${client.name})`,
      method,
      amountUsd,
      clientId: client.id,
      referenceId: client.id,
      exchangeRate,
      closureId: null,
    };
    setClients((prev) => prev.map((c) => (c.id === client.id ? updatedClient : c)));
    setCashMovements((prev) => [movement, ...prev]);
    runCloudSync(
      (async () => {
        await saveClientToDb(updatedClient);
        await saveCashMovementToDb(movement);
      })(),
      () => {
        setClients(prevClients);
        setCashMovements(prevCashMovements);
      }
    );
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
      className="shop-floor-bg min-h-screen text-zinc-900 font-sans overflow-x-hidden lg:flex lg:items-start"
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

      {/* Desktop sidebar navigation */}
      <aside className="on-dark sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#0b0d11] text-white lg:flex xl:w-72 print:hidden">
        <div className="hazard-stripe h-[3px] w-full shrink-0" />

        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="flex shrink-0 items-center gap-3 px-4 py-4 text-left cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 shadow-[0_6px_18px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.45)]">
            <Hammer className="h-5 w-5 stroke-[2.5] text-zinc-950" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-black uppercase tracking-tight text-white">
              {workshopConfig.name}
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-amber-400/90">
              Panel de taller
            </span>
          </span>
        </button>

        <div className="flex-1 px-3 pb-4">
          <p className="px-2 pb-2 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            Operación
          </p>
          <nav aria-label="Secciones del panel" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold tracking-wide transition-all cursor-pointer ${
                    isActive
                      ? 'btn-machined-gold'
                      : 'text-zinc-300 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-zinc-950/85 text-amber-300'
                          : 'border border-white/10 bg-white/10 text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <p className="px-2 pb-2 pt-6 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            Herramientas
          </p>
          <div className="flex flex-col gap-1">
            {canViewReports && (
              <button
                type="button"
                onClick={() => setReportsDrawerOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold tracking-wide text-zinc-300 transition-all hover:bg-white/[0.07] hover:text-white cursor-pointer"
                title="Reportes gerenciales, rentabilidad, cartera y auditoría"
              >
                <BarChart3 className="h-4 w-4 shrink-0 text-amber-400" />
                Reportes
              </button>
            )}
            {canAccessCash && (
              <button
                type="button"
                onClick={() => setCashDrawerOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold tracking-wide text-zinc-300 transition-all hover:bg-white/[0.07] hover:text-white cursor-pointer"
                title="Cierre de caja y gastos"
              >
                <Calculator className="h-4 w-4 shrink-0 text-emerald-400" />
                Caja y gastos
              </button>
            )}
            <button
              type="button"
              onClick={() => setRateDrawerOpen(true)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold tracking-wide text-zinc-300 transition-all hover:bg-white/[0.07] hover:text-white cursor-pointer"
              title="Tasa oficial BCV y calculadora"
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  bcvStatus === 'connected'
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]'
                    : bcvStatus === 'loading' || isSyncingBcv
                    ? 'animate-pulse bg-amber-400'
                    : 'bg-orange-500'
                }`}
              />
              <span className="font-mono text-xs font-bold tabular-nums">
                BCV {exchangeRate.toFixed(2)}
              </span>
              <span className="ml-auto font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                Tasa
              </span>
            </button>
            {canManageConfig && (
              <button
                type="button"
                onClick={() => setConfigDrawerOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold tracking-wide text-zinc-300 transition-all hover:bg-white/[0.07] hover:text-white cursor-pointer"
                title="Configuración del taller, técnicos y respaldo"
              >
                <Settings className="h-4 w-4 shrink-0 text-zinc-400" />
                Configuración
              </button>
            )}
          </div>
        </div>

        <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
          <a
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-bold uppercase tracking-wide text-zinc-400 transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <Home className="h-4 w-4 shrink-0" />
            Sitio público
          </a>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
            <span className="flex min-w-0 items-center gap-1.5 font-mono text-[11px] font-bold text-amber-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate uppercase">
                {isSupabaseConfigured ? userRole : workshopConfig.adminUser || 'ADMIN'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => handleLogout()}
              className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-zinc-300 transition-colors hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[11px] font-bold uppercase">Salir</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 lg:pb-12">
      {/* Mobile top bar */}
      <header className="on-dark sticky top-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl text-white border-b border-white/10 shadow-[0_10px_35px_rgba(0,0,0,0.28)] lg:hidden print:hidden">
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
            <a
              href="/"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 hover:text-amber-400 transition-colors"
              title="Ir al sitio público"
              aria-label="Ir al sitio público"
            >
              <Home className="w-4 h-4" />
            </a>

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

            {canManageConfig && (
              <button
                type="button"
                onClick={() => setConfigDrawerOpen(true)}
                className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 hover:text-amber-400 transition-colors cursor-pointer"
                title="Configuración del Taller, Técnicos y Respaldo"
                aria-label="Configuración del Taller"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {canViewReports && (
              <button
                type="button"
                onClick={() => setReportsDrawerOpen(true)}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Reportes Gerenciales, Rentabilidad, Cartera y Auditoría"
              >
                <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline text-[11px] sm:text-xs font-bold tracking-wide uppercase">
                  Reportes
                </span>
              </button>
            )}

            {canAccessCash && (
              <button
                type="button"
                onClick={() => setCashDrawerOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Cierre de Caja y Gastos"
              >
                <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold tracking-wide uppercase">
                  Caja
                </span>
              </button>
            )}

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
                <span className="hidden sm:inline uppercase">
                  {isSupabaseConfigured ? userRole : workshopConfig.adminUser || 'ADMIN'}
                </span>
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
      <nav className="on-dark lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-6 shadow-[0_-10px_30px_rgba(0,0,0,0.35)] print:hidden">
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
      </div>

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

      <Suspense fallback={null}>
        {cashDrawerOpen && (
          <CashDrawer
            isOpen={cashDrawerOpen}
            onClose={() => setCashDrawerOpen(false)}
            exchangeRate={exchangeRate}
            cashMovements={cashMovements}
            cashExpenses={cashExpenses}
            cashClosures={cashClosures}
            cashSummaryByMethod={cashSummaryByMethod}
            dailyCashInUsd={kpis.dailyCashInUsd}
            dailyExpensesUsd={kpis.dailyExpensesUsd}
            dailyNetCashUsd={kpis.dailyNetCashUsd}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onResetDay={handleResetCashDay}
          />
        )}

        {reportsDrawerOpen && (
          <ReportsDrawer
            isOpen={reportsDrawerOpen}
            onClose={() => setReportsDrawerOpen(false)}
            dispatches={dispatches}
            orders={orders}
            inventory={inventory}
            clients={clients}
            cashClosures={cashClosures}
            userRole={userRole}
            phase2Ready={phase2Ready}
            isSupabaseMode={isSupabaseConfigured}
            auditLogs={auditLogs}
            userRoles={userRoles}
            isLoadingAudit={isLoadingAudit}
            onRefreshAudit={() => {
              void loadAuditAndRoles();
            }}
            onUpdateUserRole={handleUpdateUserRole}
          />
        )}

        {configDrawerOpen && (
          <ConfigDrawer
            isOpen={configDrawerOpen}
            onClose={() => setConfigDrawerOpen(false)}
            config={workshopConfig}
            onSave={handleSaveConfig}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </Suspense>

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

      <Suspense fallback={null}>
        {printableDoc && (
          <PrintableDocumentDrawer
            doc={printableDoc}
            config={workshopConfig}
            exchangeRate={exchangeRate}
            onClose={() => setPrintableDoc(null)}
            onCopyText={handleCopyText}
          />
        )}
      </Suspense>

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
