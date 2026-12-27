import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Tractor,
  Trash2,
} from 'lucide-react';
import { INPUT_CLS } from '../../data/initialData';
import type { Quote, QuoteStatus, WorkshopConfig } from '../../types';
import {
  buildQuoteWhatsAppText,
  buildWhatsAppHref,
  calcItemsTotal,
  formatBs,
  formatUsd,
} from '../../utils/format';

interface QuotesViewProps {
  quotes: Quote[];
  config: WorkshopConfig;
  exchangeRate: number;
  onNewQuote: () => void;
  onEditQuote: (quote: Quote) => void;
  onDuplicateQuote: (quote: Quote) => void;
  onDeleteQuote: (quote: Quote) => void;
  onApproveQuote: (quote: Quote) => void;
  onPrintQuote: (quote: Quote) => void;
  onCopyText: (text: string, label: string) => void;
}

const STATUS_FILTERS: ('Todas' | QuoteStatus)[] = [
  'Todas',
  'Pendiente',
  'Borrador',
  'Enviada',
  'Aprobada',
  'Rechazada',
];

const STATUS_BADGE: Record<QuoteStatus, string> = {
  Aprobada: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Rechazada: 'bg-red-500/15 text-red-300 border-red-400/30',
  Borrador: 'bg-white/10 text-zinc-300 border-white/15',
  Enviada: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  Pendiente: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
};

export function QuotesView({
  quotes,
  config,
  exchangeRate,
  onNewQuote,
  onEditQuote,
  onDuplicateQuote,
  onDeleteQuote,
  onApproveQuote,
  onPrintQuote,
  onCopyText,
}: QuotesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | QuoteStatus>('Todas');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotes.filter((quote) => {
      const matchStatus = statusFilter === 'Todas' || quote.status === statusFilter;
      const matchQuery =
        !q ||
        quote.id.toLowerCase().includes(q) ||
        quote.clientName.toLowerCase().includes(q) ||
        (quote.machinery || '').toLowerCase().includes(q) ||
        quote.notes.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [quotes, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
            Presupuestos Variables
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
            Cotizaciones de Taller
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Precios manuales por trabajo, edición rápida, impresión PDF y envío por WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewQuote}
          className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          Nueva Cotización
        </button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código, cliente o maquinaria..."
            className={`${INPUT_CLS} pl-10`}
          />
        </div>
        <div className="inline-flex bg-zinc-200/80 p-1 rounded-xl border border-zinc-300/70 overflow-x-auto">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-zinc-900 text-amber-400 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="premium-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#0e1117] to-[#171c26] text-zinc-200 font-mono text-[10px] uppercase tracking-[0.14em]">
                  <th className="px-4 py-3 font-bold">Código</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Cliente / Finca</th>
                  <th className="px-4 py-3 font-bold">Maquinaria</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 font-bold text-right">Total USD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center">
                    <FileText className="w-8 h-8 mx-auto text-zinc-300 mb-2" />
                    <p className="font-bold text-zinc-800 uppercase text-xs tracking-wide">
                      Tabla de cotizaciones lista para cargar datos
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 mb-4">
                      {search || statusFilter !== 'Todas'
                        ? 'Ninguna cotización coincide con el filtro actual.'
                        : 'Crea tu primera cotización para un cliente registrado.'}
                    </p>
                    {!search && statusFilter === 'Todas' && (
                      <button
                        type="button"
                        onClick={onNewQuote}
                        className="btn-steel-sheen btn-machined-gold px-4 py-2 rounded-xl font-extrabold uppercase text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        Crear primera cotización
                      </button>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((quote) => {
            const totalUsd = calcItemsTotal(quote.items);
            const isApproved = quote.status === 'Aprobada';
            const waText = buildQuoteWhatsAppText(quote, config, exchangeRate);
            const waHref = buildWhatsAppHref(quote.clientPhone, waText);

            return (
              <div
                key={quote.id}
                className="premium-card rounded-2xl flex flex-col justify-between overflow-hidden hover:-translate-y-0.5"
              >
                <div className="px-5 py-3 bg-gradient-to-r from-[#0e1117] to-[#171c26] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {quote.id}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">• {quote.date}</span>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                      STATUS_BADGE[quote.status] || STATUS_BADGE.Pendiente
                    }`}
                  >
                    {quote.status}
                  </span>
                </div>

                <div className="p-5">
                  <div className="mb-3">
                    <h3 className="font-extrabold text-base text-zinc-900">
                      {quote.clientName}
                    </h3>
                    {quote.machinery && (
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg mt-1.5">
                        <Tractor className="w-3.5 h-3.5 text-amber-600" />
                        {quote.machinery}
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3 border border-zinc-200/80 mb-3">
                    {quote.notes}
                  </p>

                  <div className="space-y-2 border-t border-dashed border-zinc-200 pt-3">
                    {quote.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-start text-xs gap-2"
                      >
                        <div className="text-zinc-800">
                          <span className="font-mono font-bold text-zinc-900 bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 rounded mr-1.5">
                            {item.qty}x
                          </span>
                          <span>{item.description}</span>
                        </div>
                        <span className="font-mono font-bold text-zinc-900 tabular-nums shrink-0">
                          {formatUsd(item.qty * item.unitPriceUsd)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-zinc-50/90 border-t border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xl font-black text-zinc-900 tabular-nums">
                      {formatUsd(totalUsd)}
                    </div>
                    <div className="font-mono text-xs text-zinc-500 tabular-nums">
                      {formatBs(totalUsd, exchangeRate)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isApproved && (
                      <button
                        type="button"
                        onClick={() => onEditQuote(quote)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-zinc-200 hover:border-amber-400 text-zinc-800 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        title="Editar cotización"
                      >
                        <Pencil className="w-3.5 h-3.5 text-amber-600" />
                        Editar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onPrintQuote(quote)}
                      className="p-1.5 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-600 transition-colors cursor-pointer"
                      title="Imprimir / PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateQuote(quote)}
                      className="p-1.5 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-600 transition-colors cursor-pointer"
                      title="Duplicar cotización"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {!isApproved && (
                      <button
                        type="button"
                        onClick={() => onDeleteQuote(quote)}
                        className="p-1.5 rounded-lg bg-white hover:bg-red-50 border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600 transition-colors cursor-pointer"
                        title="Eliminar cotización"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!quote.clientPhone) {
                          e.preventDefault();
                          onCopyText(waText, 'Cotización copiada');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-zinc-200 hover:border-emerald-300 text-zinc-800 font-bold text-xs flex items-center gap-1 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      WhatsApp
                    </a>

                    {!isApproved ? (
                      <button
                        type="button"
                        onClick={() => onApproveQuote(quote)}
                        className="btn-machined-emerald px-3.5 py-1.5 rounded-lg font-bold uppercase text-xs flex items-center gap-1 cursor-pointer"
                      >
                        Aprobar
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        EN TALLER
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
