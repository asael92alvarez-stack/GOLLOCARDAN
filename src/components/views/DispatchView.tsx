import { useMemo, useState } from 'react';
import {
  Download,
  HardHat,
  MessageCircle,
  Printer,
  Search,
  Tractor,
  Truck,
} from 'lucide-react';
import { INPUT_CLS } from '../../data/initialData';
import type { DeliveryNote, WorkshopConfig, WorkshopOrder } from '../../types';
import {
  buildDeliveryNoteWhatsAppText,
  buildWhatsAppHref,
  calcDepositsTotal,
  calcItemsTotal,
  downloadCsv,
  formatBsDirect,
  formatUsd,
} from '../../utils/format';

interface DispatchViewProps {
  tab: 'pendientes' | 'historial';
  onTabChange: (tab: 'pendientes' | 'historial') => void;
  orders: WorkshopOrder[];
  dispatches: DeliveryNote[];
  config: WorkshopConfig;
  onStartDispatch: (order: WorkshopOrder) => void;
  onViewNote: (note: DeliveryNote) => void;
  onCopyText: (text: string, label: string) => void;
}

export function DispatchView({
  tab,
  onTabChange,
  orders,
  dispatches,
  config,
  onStartDispatch,
  onViewNote,
  onCopyText,
}: DispatchViewProps) {
  const [search, setSearch] = useState('');

  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'Listo para Despacho'),
    [orders]
  );

  const filteredDispatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dispatches;
    return dispatches.filter(
      (n) =>
        n.id.toLowerCase().includes(q) ||
        n.orderId.toLowerCase().includes(q) ||
        n.clientName.toLowerCase().includes(q) ||
        (n.machinery || '').toLowerCase().includes(q) ||
        n.paymentMethod.toLowerCase().includes(q)
    );
  }, [dispatches, search]);

  const handleExportCsv = () => {
    downloadCsv(
      `notas_entrega_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Nota',
        'Origen',
        'Fecha',
        'Cliente',
        'RIF',
        'Maquinaria',
        'Técnico',
        'Método',
        'Total USD',
        'Abonado Previo',
        'Pagado Retiro',
        'Total Bs',
      ],
      filteredDispatches.map((n) => [
        n.id,
        n.orderId,
        n.date,
        n.clientName,
        n.clientRif,
        n.machinery,
        n.technician,
        n.paymentMethod,
        n.totalUsd.toFixed(2),
        n.paidPreviouslyUsd.toFixed(2),
        n.paidAtDispatchUsd.toFixed(2),
        n.totalBs.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
            Salida y Facturación
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
            Despacho y Notas de Entrega
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Cierra trabajos terminados, aplica anticipos y genera la Nota de Entrega oficial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex bg-zinc-200/80 p-1 rounded-xl border border-zinc-300/70">
            <button
              type="button"
              onClick={() => onTabChange('pendientes')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                tab === 'pendientes'
                  ? 'bg-zinc-900 text-amber-400 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Pendientes ({readyOrders.length})
            </button>
            <button
              type="button"
              onClick={() => onTabChange('historial')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                tab === 'historial'
                  ? 'bg-zinc-900 text-amber-400 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Historial ({dispatches.length})
            </button>
          </div>
          {tab === 'historial' && filteredDispatches.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-2 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 text-xs font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          )}
        </div>
      </div>

      {tab === 'pendientes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {readyOrders.length === 0 ? (
            <div className="col-span-full premium-card rounded-2xl p-10 text-center">
              <Truck className="w-10 h-10 mx-auto text-zinc-300 mb-2" />
              <p className="font-bold text-zinc-800 uppercase text-sm">
                No hay trabajos pendientes por despachar.
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Cuando marques una orden como &quot;Listo para Despacho&quot; en Taller aparecerá aquí.
              </p>
            </div>
          ) : (
            readyOrders.map((order) => {
              const totalUsd = calcItemsTotal(order.items);
              const paidUsd = calcDepositsTotal(order.deposits);
              const remainingUsd = Math.max(0, totalUsd - paidUsd);
              return (
                <div
                  key={order.id}
                  className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {order.id} • LISTO PARA RETIRAR
                      </span>
                      <span className="font-mono text-xs text-zinc-400">{order.date}</span>
                    </div>
                    <h3 className="font-extrabold text-lg text-zinc-900">{order.clientName}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {order.machinery && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          <Tractor className="w-3.5 h-3.5 text-amber-600" /> {order.machinery}
                        </span>
                      )}
                      {order.technician && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md">
                          <HardHat className="w-3.5 h-3.5 text-amber-600" /> {order.technician}
                        </span>
                      )}
                    </div>

                    <div className="bg-zinc-50 rounded-xl border border-zinc-200/80 p-3 space-y-1.5 mt-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-xs">
                          <span className="text-zinc-800">
                            <strong className="font-mono text-zinc-950">{item.qty}x</strong>{' '}
                            {item.description}
                          </span>
                          <span className="font-mono font-bold text-zinc-900">
                            {formatUsd(item.qty * item.unitPriceUsd)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-zinc-200/80 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="font-mono text-xs space-y-0.5 tabular-nums">
                      <div className="text-zinc-500">
                        TOTAL: <strong className="text-zinc-900">{formatUsd(totalUsd)}</strong>
                      </div>
                      <div className="text-emerald-600 font-semibold">
                        ABONADO: -{formatUsd(paidUsd)}
                      </div>
                      <div className="text-base font-black text-zinc-900">
                        RESTA: {formatUsd(remainingUsd)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartDispatch(order)}
                      className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      Despachar y Emitir Nota
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nota de entrega, cliente, maquinaria o método de pago..."
              className={`${INPUT_CLS} pl-10`}
            />
          </div>

          {filteredDispatches.length === 0 ? (
            <div className="premium-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#0e1117] to-[#171c26] text-zinc-200 font-mono text-[10px] uppercase tracking-[0.14em]">
                      <th className="px-4 py-3 font-bold">Nota</th>
                      <th className="px-4 py-3 font-bold">Origen</th>
                      <th className="px-4 py-3 font-bold">Fecha</th>
                      <th className="px-4 py-3 font-bold">Cliente</th>
                      <th className="px-4 py-3 font-bold">Método</th>
                      <th className="px-4 py-3 font-bold text-right">Total USD</th>
                      <th className="px-4 py-3 font-bold text-right">Total Bs</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center">
                        <Truck className="w-8 h-8 mx-auto text-zinc-300 mb-2" />
                        <p className="font-bold text-zinc-800 uppercase text-xs tracking-wide">
                          Tabla de notas de entrega lista
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                          {search
                            ? 'No hay notas de entrega que coincidan con la búsqueda.'
                            : 'Las notas emitidas por despacho o ventas de mostrador aparecerán aquí.'}
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            filteredDispatches.map((note) => {
              const waText = buildDeliveryNoteWhatsAppText(note, config);
              const waHref = buildWhatsAppHref(note.clientPhone, waText);
              return (
                <div
                  key={note.id}
                  className="premium-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-black bg-zinc-900 text-amber-400 px-2.5 py-0.5 rounded-md">
                        {note.id}
                      </span>
                      <span className="font-mono text-[11px] font-semibold bg-zinc-100 border border-zinc-200 text-zinc-700 px-2.5 py-0.5 rounded-full">
                        {note.paymentMethod}
                      </span>
                      <span className="font-mono text-xs text-zinc-400">{note.date}</span>
                    </div>
                    <h3 className="font-extrabold text-base text-zinc-900 mt-1.5">
                      {note.clientName}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Equipo: <strong className="text-zinc-800">{note.machinery || 'N/A'}</strong>{' '}
                      • Origen: <span className="font-mono font-bold text-zinc-700">{note.orderId}</span>
                      {note.technician && ` • ${note.technician}`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="text-left sm:text-right">
                      <div className="font-mono text-lg font-black text-emerald-700 tabular-nums">
                        {formatUsd(note.totalUsd)}
                      </div>
                      <div className="font-mono text-xs text-zinc-500 tabular-nums">
                        {formatBsDirect(note.totalBs)}
                      </div>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!note.clientPhone) {
                          e.preventDefault();
                          onCopyText(waText, 'Nota de entrega copiada');
                        }
                      }}
                      className="p-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-zinc-200 hover:border-emerald-300 text-emerald-600 transition-colors inline-flex items-center"
                      title="Enviar por WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onViewNote(note)}
                      className="btn-machined-dark px-3.5 py-2 rounded-xl text-amber-400 font-bold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Ver / PDF
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
