import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  HardHat,
  Search,
  Tractor,
  Truck,
} from 'lucide-react';
import { INPUT_CLS, SELECT_CLS } from '../../data/initialData';
import type { OrderStatus, WorkshopConfig, WorkshopOrder } from '../../types';
import { calcDepositsTotal, calcItemsTotal, formatUsd } from '../../utils/format';

interface WorkshopViewProps {
  orders: WorkshopOrder[];
  config: WorkshopConfig;
  onOpenOrder: (orderId: string) => void;
  onAdvanceOrder: (orderId: string) => void;
  onRevertOrder: (orderId: string) => void;
  onGoToDispatch: () => void;
}

const COLUMNS: {
  status: OrderStatus;
  bayTag: string;
  headerBg: string;
  accentText: string;
  dot: string;
  nextLabel: string | null;
  hasPrev: boolean;
}[] = [
  {
    status: 'Recibido',
    bayTag: 'BAHÍA 01',
    headerBg: 'bg-gradient-to-r from-[#181b22] to-[#232732]',
    accentText: 'text-zinc-300',
    dot: 'bg-zinc-400',
    nextLabel: 'Iniciar Trabajo',
    hasPrev: false,
  },
  {
    status: 'En Proceso',
    bayTag: 'BAHÍA 02 • TORNO / SOLDADURA',
    headerBg: 'bg-gradient-to-r from-[#13161d] to-[#1f1a14]',
    accentText: 'text-amber-400',
    dot: 'bg-amber-400',
    nextLabel: 'Marcar Listo',
    hasPrev: true,
  },
  {
    status: 'Listo para Despacho',
    bayTag: 'BAHÍA 03 • SALIDA',
    headerBg: 'bg-gradient-to-r from-[#0d1f18] to-[#122b21]',
    accentText: 'text-emerald-400',
    dot: 'bg-emerald-400',
    nextLabel: null,
    hasPrev: true,
  },
];

export function WorkshopView({
  orders,
  config,
  onOpenOrder,
  onAdvanceOrder,
  onRevertOrder,
  onGoToDispatch,
}: WorkshopViewProps) {
  const [search, setSearch] = useState('');
  const [techFilter, setTechFilter] = useState('Todos');

  const techOptions = useMemo(() => {
    const set = new Set<string>(['Todos', 'Sin asignar', ...config.technicians]);
    orders.forEach((o) => {
      if (o.technician) set.add(o.technician);
    });
    return Array.from(set);
  }, [config.technicians, orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const tech = o.technician || 'Sin asignar';
      const matchTech = techFilter === 'Todos' || tech === techFilter;
      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        (o.machinery || '').toLowerCase().includes(q) ||
        o.notes.toLowerCase().includes(q);
      return matchTech && matchQuery;
    });
  }, [orders, search, techFilter]);

  return (
    <div className="space-y-5">
      <div className="premium-card p-5 rounded-2xl">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-600">
          Control de Producción
        </span>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
          Bahías de Taller y Tornería
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500">
          Abre cualquier boleta para asignar técnico, cargar trabajos/repuestos extra, subir fotos o descontar consumibles.
        </p>
      </div>

      {/* Search & Technician filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar orden, cliente o maquinaria..."
            className={`${INPUT_CLS} pl-10`}
          />
        </div>
        <select
          value={techFilter}
          onChange={(e) => setTechFilter(e.target.value)}
          className={`${SELECT_CLS} sm:w-64`}
          aria-label="Filtrar por técnico"
        >
          {techOptions.map((t) => (
            <option key={t} value={t}>
              {t === 'Todos' ? 'Todos los técnicos' : t}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colOrders = filteredOrders.filter((o) => o.status === col.status);
          return (
            <div
              key={col.status}
              className="bg-zinc-900/[0.04] rounded-2xl border border-zinc-300/70 overflow-hidden"
            >
              <div className={`${col.headerBg} px-4 py-3.5 flex items-center justify-between`}>
                <div>
                  <span
                    className={`font-mono text-[10px] font-bold flex items-center gap-1.5 ${col.accentText}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${col.dot}`} />
                    {col.bayTag}
                  </span>
                  <span className="font-bold text-xs uppercase tracking-wider text-white mt-0.5 block">
                    {col.status}
                  </span>
                </div>
                <span className="font-mono text-xs font-black bg-white/10 border border-white/15 text-white px-2.5 py-0.5 rounded-lg">
                  {colOrders.length}
                </span>
              </div>

              <div className="p-3 space-y-3">
                {colOrders.length === 0 ? (
                  <div className="p-8 text-center font-mono text-xs text-zinc-400 border border-dashed border-zinc-300 rounded-xl bg-white/60">
                    SIN ÓRDENES EN ESTA BAHÍA
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const totalUsd = calcItemsTotal(order.items);
                    const paidUsd = calcDepositsTotal(order.deposits);
                    const remainingUsd = Math.max(0, totalUsd - paidUsd);
                    const paidPct =
                      totalUsd > 0 ? Math.min(100, Math.round((paidUsd / totalUsd) * 100)) : 0;

                    return (
                      <div
                        key={order.id}
                        className="premium-card rounded-xl p-4 space-y-3 hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                          <span className="font-mono text-xs font-black bg-zinc-900 text-amber-400 px-2.5 py-0.5 rounded-md">
                            {order.id}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {order.date}
                          </span>
                        </div>

                        <div
                          onClick={() => onOpenOrder(order.id)}
                          className="cursor-pointer group"
                        >
                          <h4 className="font-extrabold text-sm text-zinc-900 group-hover:text-amber-700 transition-colors">
                            {order.clientName}
                          </h4>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {order.machinery && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                <Tractor className="w-3 h-3 text-amber-600" /> {order.machinery}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md">
                              <HardHat className="w-3 h-3 text-amber-600" />
                              {order.technician || 'Sin asignar'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-500 mt-2 line-clamp-2">{order.notes}</p>
                        </div>

                        <div className="space-y-1.5 bg-zinc-50 p-2.5 rounded-lg border border-zinc-200/80">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-zinc-500">
                              ABONO <strong className="text-zinc-900">{formatUsd(paidUsd)}</strong>
                            </span>
                            <span className="text-orange-600 font-bold">
                              RESTA {formatUsd(remainingUsd)}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all rounded-full"
                              style={{ width: `${paidPct}%` }}
                            />
                          </div>
                        </div>

                        {(order.photos?.before || order.photos?.after) && (
                          <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            <Camera className="w-3 h-3" /> Fotos Antes/Después
                          </div>
                        )}

                        <div className="border-t border-zinc-100 pt-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {col.hasPrev && (
                              <button
                                type="button"
                                onClick={() => onRevertOrder(order.id)}
                                className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors cursor-pointer"
                                title="Regresar a la etapa anterior"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenOrder(order.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Abrir Boleta
                            </button>
                          </div>

                          {col.nextLabel ? (
                            <button
                              type="button"
                              onClick={() => onAdvanceOrder(order.id)}
                              className="btn-machined-dark px-3 py-1.5 rounded-lg text-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              {col.nextLabel}
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onGoToDispatch}
                              className="btn-machined-emerald px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              Despachar
                              <Truck className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
