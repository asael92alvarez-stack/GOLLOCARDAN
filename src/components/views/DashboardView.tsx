import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  HardHat,
  Package,
  Plus,
  ShoppingBag,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {
  InventoryItem,
  TabId,
  WorkshopConfig,
  WorkshopOrder,
} from '../../types';
import { formatBs, formatUsd } from '../../utils/format';
import { AnimatedNumber } from '../ui/AnimatedNumber';

interface CashMethodSummary {
  method: string;
  inUsd: number;
  outUsd: number;
  netUsd: number;
}

interface DashboardViewProps {
  config: WorkshopConfig;
  exchangeRate: number;
  kpis: {
    pendingQuotes: number;
    activeOrders: number;
    readyToDispatch: number;
    dailyCashInUsd: number;
    dailyExpensesUsd: number;
    dailyNetCashUsd: number;
    totalReceivables: number;
    lowStockItems: InventoryItem[];
  };
  orders: WorkshopOrder[];
  dispatchesCount: number;
  cashSummaryByMethod: CashMethodSummary[];
  onNavigate: (tab: TabId, dispatchTab?: 'pendientes' | 'historial') => void;
  onOpenNewQuote: () => void;
  onOpenNewPart: () => void;
  onOpenPos: () => void;
  onOpenCash: () => void;
  onRestock: (item: InventoryItem) => void;
  onOpenOrder: (orderId: string) => void;
}

export function DashboardView({
  config,
  exchangeRate,
  kpis,
  orders,
  dispatchesCount,
  cashSummaryByMethod,
  onNavigate,
  onOpenNewQuote,
  onOpenNewPart,
  onOpenPos,
  onOpenCash,
  onRestock,
  onOpenOrder,
}: DashboardViewProps) {
  const techNames = Array.from(
    new Set([
      ...config.technicians,
      ...orders.map((o) => o.technician).filter((t) => t && t !== 'Sin asignar'),
    ])
  );
  const workload = techNames.map((name) => {
    const active = orders.filter(
      (o) => o.technician === name && o.status !== 'Listo para Despacho'
    ).length;
    const ready = orders.filter(
      (o) => o.technician === name && o.status === 'Listo para Despacho'
    ).length;
    return { name, active, ready, total: active + ready };
  });
  const unassignedCount = orders.filter(
    (o) => !o.technician || o.technician === 'Sin asignar'
  ).length;
  const maxMethodVal = Math.max(
    1,
    ...cashSummaryByMethod.map((m) => Math.max(m.inUsd, m.outUsd))
  );

  const stages = [
    {
      step: '01 • PRESUPUESTO',
      label: 'Cotizaciones',
      sub: 'Evaluación y precio libre',
      value: kpis.pendingQuotes,
      dot: 'bg-amber-500',
      ring: 'hover:border-amber-400/70',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      tab: 'cotizaciones' as TabId,
    },
    {
      step: '02 • PRODUCCIÓN',
      label: 'Torno y Soldadura',
      sub: 'Piezas en ejecución',
      value: kpis.activeOrders,
      dot: 'bg-orange-500',
      ring: 'hover:border-orange-400/70',
      badge: 'bg-orange-50 text-orange-800 border-orange-200',
      tab: 'taller' as TabId,
    },
    {
      step: '03 • SALIDA',
      label: 'Listo p/ Retirar',
      sub: 'En zona de despacho',
      value: kpis.readyToDispatch,
      dot: 'bg-emerald-500',
      ring: 'hover:border-emerald-400/70',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      tab: 'despacho' as TabId,
      dispatchTab: 'pendientes' as const,
    },
    {
      step: '04 • COMPLETADO',
      label: 'Entregados',
      sub: 'Notas de entrega emitidas',
      value: dispatchesCount,
      dot: 'bg-zinc-700',
      ring: 'hover:border-zinc-400',
      badge: 'bg-zinc-100 text-zinc-800 border-zinc-200',
      tab: 'despacho' as TabId,
      dispatchTab: 'historial' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Command Banner in Anodized Steel */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e1117] via-[#151922] to-[#0c0e13] text-white p-5 sm:p-6 border border-white/10 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)]">
        <div
          className="absolute -right-16 -top-24 w-72 h-72 rounded-full pointer-events-none opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)' }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/25 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Centro de Mando • Turno Activo
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-2.5">
              Piso de Taller y Mostrador
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl">
              Control unificado de cotizaciones a medida, bahías de tornería y soldadura, venta directa de repuestos y notas de entrega.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNewQuote}
              className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Nueva Cotización
            </button>
            <button
              type="button"
              onClick={onOpenPos}
              className="btn-machined-emerald px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-100" />
              Venta Mostrador
            </button>
            <button
              type="button"
              onClick={onOpenNewPart}
              className="px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-bold uppercase tracking-wide text-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <Package className="w-4 h-4 text-amber-400" />
              + Repuesto
            </button>
          </div>
        </div>
      </div>

      {/* Station Flow */}
      <div className="premium-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-zinc-950/[0.03] border-b border-zinc-200/80 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-zinc-700 flex items-center gap-2">
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            Flujo de Estaciones de Trabajo
          </span>
          <span className="text-[11px] font-mono font-semibold text-zinc-500 tabular-nums">
            TASA BCV: <strong className="text-zinc-900">{exchangeRate.toFixed(2)} Bs/$</strong>
          </span>
        </div>
        <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {stages.map((stage) => (
            <button
              key={stage.step}
              type="button"
              onClick={() => onNavigate(stage.tab, stage.dispatchTab)}
              className={`group text-left p-4 rounded-xl border border-zinc-200/90 ${stage.ring} bg-white hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${stage.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${stage.dot}`} />
                  {stage.step}
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="font-mono text-3xl font-black text-zinc-900 tabular-nums tracking-tight">
                <AnimatedNumber value={stage.value} />
              </div>
              <div className="text-sm font-bold text-zinc-900 mt-1">{stage.label}</div>
              <div className="text-[11px] text-zinc-500">{stage.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Financial & Warehouse KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          onClick={onOpenCash}
          className="premium-card rounded-2xl p-5 flex items-start justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div>
            <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
              Saldo Real en Caja Hoy
            </span>
            <div className="font-mono text-2xl sm:text-3xl font-black text-zinc-900 mt-1.5 tabular-nums tracking-tight">
              <AnimatedNumber value={kpis.dailyNetCashUsd} format={formatUsd} />
            </div>
            <div className="font-mono text-[11px] text-zinc-500 mt-1 tabular-nums">
              Ing: <span className="text-emerald-700 font-semibold">{formatUsd(kpis.dailyCashInUsd)}</span> • Gastos:{' '}
              <span className="text-red-600 font-semibold">-{formatUsd(kpis.dailyExpensesUsd)}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/80 border border-emerald-200/80 text-emerald-700">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('clientes')}
          className="premium-card rounded-2xl p-5 flex items-start justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div>
            <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
              Cuentas por Cobrar
            </span>
            <div className="font-mono text-2xl sm:text-3xl font-black text-zinc-900 mt-1.5 tabular-nums tracking-tight">
              <AnimatedNumber value={kpis.totalReceivables} format={formatUsd} />
            </div>
            <div className="font-mono text-xs text-zinc-500 mt-1 tabular-nums">
              {formatBs(kpis.totalReceivables, exchangeRate)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/80 border border-amber-200/80 text-amber-700">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="premium-card rounded-2xl p-5 flex items-start justify-between sm:col-span-2 lg:col-span-1">
          <div>
            <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
              Alertas de Almacén
            </span>
            <div className="font-mono text-2xl sm:text-3xl font-black text-orange-600 mt-1.5 tabular-nums tracking-tight">
              <AnimatedNumber value={kpis.lowStockItems.length} /> ÍTEMS
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventario')}
              className="text-xs font-bold text-zinc-700 hover:text-amber-700 mt-1 inline-flex items-center gap-1 cursor-pointer"
            >
              Reponer repuestos <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-3 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100/80 border border-orange-200/80 text-orange-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Added Analytics Row styled to match original industrial theme */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 premium-card rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-950/[0.025]">
            <span className="font-mono font-bold text-[11px] uppercase tracking-[0.14em] text-zinc-800">
              Flujo de Caja por Método
            </span>
            <button
              type="button"
              onClick={onOpenCash}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 uppercase tracking-wide cursor-pointer"
            >
              Abrir caja →
            </button>
          </div>
          <div className="p-5 space-y-4 flex-1">
            {cashSummaryByMethod.map((item) => {
              const inPct = Math.round((item.inUsd / maxMethodVal) * 100);
              const outPct = Math.round((item.outUsd / maxMethodVal) * 100);
              return (
                <div key={item.method} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                    <span className="font-bold text-zinc-900">{item.method}</span>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                      <span className="text-emerald-700 font-semibold">+{formatUsd(item.inUsd)}</span>
                      {' • '}
                      <span className="text-red-600 font-semibold">-{formatUsd(item.outUsd)}</span>
                      {' • '}
                      <strong className="text-zinc-900">Neto {formatUsd(item.netUsd)}</strong>
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-2 bg-zinc-200/80 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-300"
                        style={{ width: `${inPct}%` }}
                      />
                    </div>
                    {item.outUsd > 0 && (
                      <div className="w-full h-1.5 bg-zinc-200/70 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-red-500 to-orange-400 rounded-full transition-all duration-300"
                          style={{ width: `${outPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 premium-card rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-950/[0.025]">
            <span className="font-mono font-bold text-[11px] uppercase tracking-[0.14em] text-zinc-800 flex items-center gap-2">
              <HardHat className="w-3.5 h-3.5 text-amber-600" />
              Carga por Técnico
            </span>
            <span className="font-mono text-[11px] font-bold text-zinc-500">
              {orders.length} OT
            </span>
          </div>
          <div className="divide-y divide-zinc-200/70 flex-1">
            {workload.length === 0 && unassignedCount === 0 ? (
              <p className="p-6 text-sm text-zinc-500 text-center">Sin órdenes activas.</p>
            ) : (
              <>
                {workload.map((w) => (
                  <div key={w.name} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/30 transition-colors">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-zinc-900 truncate">{w.name}</div>
                      <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {w.active} en taller • {w.ready} listas
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black bg-zinc-900 text-amber-400 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                      {w.total}
                    </span>
                  </div>
                ))}
                {unassignedCount > 0 && (
                  <div className="px-5 py-3.5 flex items-center justify-between gap-3 bg-amber-50/50">
                    <div>
                      <div className="text-sm font-bold text-amber-900">Sin asignar</div>
                      <div className="font-mono text-[11px] text-amber-700">Asignar en boleta</div>
                    </div>
                    <span className="font-mono text-xs font-black bg-amber-500 text-zinc-950 px-2.5 py-1 rounded-lg tabular-nums">
                      {unassignedCount}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts Table + Quick Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="premium-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-950/[0.025]">
            <div className="flex items-center gap-2 font-mono font-bold text-[11px] uppercase tracking-[0.14em] text-zinc-800">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              Repuestos e Insumos Críticos ({kpis.lowStockItems.length})
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventario')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 uppercase tracking-wide cursor-pointer"
            >
              Ver almacén →
            </button>
          </div>
          <div className="divide-y divide-zinc-200/70">
            {kpis.lowStockItems.length === 0 ? (
              <p className="p-6 text-sm text-zinc-500 text-center">
                Todo el almacén está por encima del stock mínimo.
              </p>
            ) : (
              kpis.lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-amber-50/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-zinc-800 bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded-lg shrink-0">
                      {item.sku}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-zinc-900 truncate">{item.name}</div>
                      <div className="text-xs text-zinc-500 font-mono">
                        STOCK {item.stock} / MÍN {item.minStock}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestock(item)}
                    className="btn-machined-dark px-3 py-1.5 rounded-lg text-amber-400 font-bold text-xs cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    + Reponer
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="premium-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-950/[0.025]">
            <span className="font-mono font-bold text-[11px] uppercase tracking-[0.14em] text-zinc-800">
              Órdenes Activas en Bahías ({orders.length})
            </span>
            <button
              type="button"
              onClick={() => onNavigate('taller')}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 uppercase tracking-wide cursor-pointer"
            >
              Ver taller →
            </button>
          </div>
          <div className="divide-y divide-zinc-200/70">
            {orders.length === 0 ? (
              <p className="p-6 text-sm text-zinc-500 text-center">No hay órdenes activas.</p>
            ) : (
              orders.slice(0, 4).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onOpenOrder(o.id)}
                  className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-black bg-zinc-900 text-amber-400 px-2.5 py-1 rounded-lg shrink-0">
                      {o.id}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-zinc-900 truncate">{o.clientName}</div>
                      <div className="text-xs text-zinc-500 truncate">
                        {o.machinery || 'Taller'} • {o.status}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
