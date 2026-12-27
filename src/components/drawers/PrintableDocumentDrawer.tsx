import { Copy, MessageCircle, Printer } from 'lucide-react';
import type { DeliveryNote, Quote, WorkshopConfig } from '../../types';
import {
  buildDeliveryNoteWhatsAppText,
  buildQuoteWhatsAppText,
  buildWhatsAppHref,
  calcItemsTotal,
  formatBs,
  formatBsDirect,
  formatUsd,
} from '../../utils/format';
import { Drawer } from '../ui/Drawer';

export type PrintableDoc =
  | { kind: 'note'; data: DeliveryNote }
  | { kind: 'quote'; data: Quote };

interface PrintableDocumentDrawerProps {
  doc: PrintableDoc | null;
  config: WorkshopConfig;
  exchangeRate: number;
  onClose: () => void;
  onCopyText: (text: string, label: string) => void;
}

export function PrintableDocumentDrawer({
  doc,
  config,
  exchangeRate,
  onClose,
  onCopyText,
}: PrintableDocumentDrawerProps) {
  if (!doc) return null;

  const isNote = doc.kind === 'note';
  const title = isNote ? `Nota de entrega ${doc.data.id}` : `Cotización ${doc.data.id}`;
  const waText = isNote
    ? buildDeliveryNoteWhatsAppText(doc.data, config)
    : buildQuoteWhatsAppText(doc.data, config, exchangeRate);
  const waHref = buildWhatsAppHref(doc.data.clientPhone, waText);

  const items = doc.data.items;
  const totalUsd = isNote ? doc.data.totalUsd : calcItemsTotal(doc.data.items);

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={title}
      subtitle="Documento listo para imprimir, guardar en PDF o compartir"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            Imprimir / PDF
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => onCopyText(waText, 'Texto copiado al portapapeles')}
            className="py-2.5 px-3 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copiar
          </button>
        </div>

        <div
          id="printable-document"
          className="bg-white rounded-xl border border-zinc-200 p-6 space-y-5 text-xs"
        >
          <div className="flex justify-between items-start gap-4 border-b border-zinc-200 pb-4">
            <div>
              <h3 className="font-bold text-lg text-zinc-900">{config.name}</h3>
              <p className="text-[11px] text-zinc-600 mt-0.5">{config.subtitle}</p>
              <p className="text-[11px] font-mono text-zinc-500 mt-1">
                RIF: {config.rif} · Tel: {config.phone}
              </p>
              {config.address && <p className="text-[11px] text-zinc-500">{config.address}</p>}
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                {isNote ? 'Nota de entrega' : 'Cotización'}
              </div>
              <div className="font-mono text-base font-bold text-zinc-900 mt-0.5">
                {doc.data.id}
              </div>
              <div className="font-mono text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                {doc.data.date}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-zinc-50 rounded-lg p-3.5 border border-zinc-100">
            <div>
              <span className="text-[10px] font-semibold text-zinc-500 block">Cliente / Finca</span>
              <span className="font-bold text-zinc-900">{doc.data.clientName}</span>
              {isNote && (
                <span className="block font-mono text-[11px] text-zinc-500 mt-0.5">
                  RIF: {doc.data.clientRif}
                </span>
              )}
              {doc.data.clientPhone && (
                <span className="block font-mono text-[11px] text-zinc-500">
                  Tel: {doc.data.clientPhone}
                </span>
              )}
            </div>
            <div>
              <span className="text-[10px] font-semibold text-zinc-500 block">
                {isNote ? 'Maquinaria / Origen' : 'Maquinaria / Estado'}
              </span>
              <span className="font-bold text-zinc-900">{doc.data.machinery || 'N/A'}</span>
              {isNote ? (
                <>
                  <span className="block font-mono text-[11px] text-zinc-500 mt-0.5">
                    {doc.data.orderId} · {doc.data.paymentMethod}
                  </span>
                  {doc.data.technician && (
                    <span className="block text-[11px] text-zinc-600">
                      Técnico: {doc.data.technician}
                    </span>
                  )}
                </>
              ) : (
                <span className="block text-[11px] text-zinc-500 mt-0.5">
                  Estado: {doc.data.status}
                </span>
              )}
            </div>
          </div>

          {!isNote && doc.data.notes && (
            <p className="text-xs text-zinc-600 leading-relaxed">{doc.data.notes}</p>
          )}

          <div className="border-t border-b border-zinc-200 py-3 space-y-2">
            <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wide text-zinc-500 pb-1">
              <span>Descripción</span>
              <span>Subtotal</span>
            </div>
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 text-zinc-800">
                <span>
                  <strong className="font-mono text-zinc-900 mr-1.5 tabular-nums">{item.qty}x</strong>
                  {item.description}
                </span>
                <span className="font-mono font-semibold text-zinc-900 tabular-nums shrink-0">
                  {formatUsd(item.qty * item.unitPriceUsd)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1 font-mono tabular-nums">
            <div className="flex justify-between font-bold text-sm text-zinc-900">
              <span>Total USD</span>
              <span>{formatUsd(totalUsd)}</span>
            </div>
            <div className="flex justify-between text-zinc-500 text-[11px]">
              <span>
                Total Bs (Tasa {isNote ? doc.data.exchangeRate.toFixed(2) : exchangeRate.toFixed(2)})
              </span>
              <span>
                {isNote
                  ? formatBsDirect(doc.data.totalBs)
                  : formatBs(totalUsd, exchangeRate)}
              </span>
            </div>
            {isNote && (
              <div className="border-t border-zinc-200 pt-2 mt-2 space-y-0.5 text-[11px]">
                <div className="flex justify-between text-emerald-700">
                  <span>Abonado previamente</span>
                  <span>{formatUsd(doc.data.paidPreviouslyUsd)}</span>
                </div>
                <div className="flex justify-between font-bold text-zinc-900">
                  <span>Pagado al retirar</span>
                  <span>{formatUsd(doc.data.paidAtDispatchUsd)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-8 pt-10 text-center text-[11px] font-medium text-zinc-600">
            <div className="border-t border-zinc-400 pt-1.5">
              {isNote ? 'Entregado por' : 'Emitido por'}
            </div>
            <div className="border-t border-zinc-400 pt-1.5">
              {isNote ? 'Recibido conforme' : 'Aprobación cliente'}
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
