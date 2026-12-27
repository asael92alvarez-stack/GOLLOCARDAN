import { FileText, Printer, Wrench } from 'lucide-react';
import type { Client, DeliveryNote, Quote, WorkshopOrder } from '../../types';
import { calcDepositsTotal, calcItemsTotal, formatUsd } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface ClientHistoryDrawerProps {
  client: Client | null;
  quotes: Quote[];
  orders: WorkshopOrder[];
  dispatches: DeliveryNote[];
  onClose: () => void;
  onOpenOrder: (orderId: string) => void;
  onViewNote: (note: DeliveryNote) => void;
  onPrintQuote: (quote: Quote) => void;
}

export function ClientHistoryDrawer({
  client,
  quotes,
  orders,
  dispatches,
  onClose,
  onOpenOrder,
  onViewNote,
  onPrintQuote,
}: ClientHistoryDrawerProps) {
  if (!client) return null;

  const clientQuotes = quotes.filter((q) => q.clientId === client.id);
  const clientOrders = orders.filter((o) => o.clientId === client.id);
  const clientNotes = dispatches.filter((d) => d.clientId === client.id);

  const lifetimeUsd = clientNotes.reduce((sum, n) => sum + n.totalUsd, 0);

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={client.name}
      subtitle={`${client.rif} · ${client.phone}`}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 bg-white border border-zinc-200 rounded-xl">
            <p className="text-xs text-zinc-500">Facturado histórico</p>
            <p className="font-mono text-xl font-bold text-zinc-900 mt-1 tabular-nums">
              {formatUsd(lifetimeUsd)}
            </p>
          </div>
          <div className="p-4 bg-white border border-zinc-200 rounded-xl">
            <p className="text-xs text-zinc-500">Saldo pendiente</p>
            <p
              className={`font-mono text-xl font-bold mt-1 tabular-nums ${
                client.balanceUsd > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {formatUsd(client.balanceUsd)}
            </p>
          </div>
        </div>

        {/* Active orders */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            Órdenes activas en taller ({clientOrders.length})
          </h3>
          {clientOrders.length === 0 ? (
            <p className="text-xs text-zinc-500 bg-white border border-zinc-200 rounded-xl p-4">
              Sin órdenes activas.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 bg-white border border-zinc-200 rounded-xl overflow-hidden">
              {clientOrders.map((o) => {
                const total = calcItemsTotal(o.items);
                const paid = calcDepositsTotal(o.deposits);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOrder(o.id);
                    }}
                    className="w-full text-left p-3.5 hover:bg-zinc-50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-zinc-900">
                        {o.id} · {o.status}
                      </p>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">{o.machinery || 'Taller'}</p>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <div className="font-bold text-zinc-900">{formatUsd(total)}</div>
                      <div className="text-emerald-700">Abono {formatUsd(paid)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Quotes */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold text-zinc-700 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-zinc-500" />
            Cotizaciones ({clientQuotes.length})
          </h3>
          {clientQuotes.length === 0 ? (
            <p className="text-xs text-zinc-500 bg-white border border-zinc-200 rounded-xl p-4">
              Sin cotizaciones registradas.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 bg-white border border-zinc-200 rounded-xl overflow-hidden">
              {clientQuotes.map((q) => (
                <div key={q.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-zinc-900">
                      {q.id} · {q.status}
                    </p>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                      {q.date} · {q.machinery || 'General'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-bold text-zinc-900 tabular-nums">
                      {formatUsd(calcItemsTotal(q.items))}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPrintQuote(q)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                      aria-label="Imprimir cotización"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Delivery Notes */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold text-zinc-700">
            Notas de entrega ({clientNotes.length})
          </h3>
          {clientNotes.length === 0 ? (
            <p className="text-xs text-zinc-500 bg-white border border-zinc-200 rounded-xl p-4">
              Sin entregas completadas aún.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 bg-white border border-zinc-200 rounded-xl overflow-hidden">
              {clientNotes.map((n) => (
                <div key={n.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-zinc-900">
                      {n.id} · {n.paymentMethod}
                    </p>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{n.date}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                      {formatUsd(n.totalUsd)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewNote(n)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                      aria-label="Ver nota de entrega"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Drawer>
  );
}
