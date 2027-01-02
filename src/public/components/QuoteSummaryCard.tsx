import { Check, CheckCircle2, Copy, MessageCircle, Send } from 'lucide-react';
import { formatPriceUsd } from '../data/catalog';
import { btnPrimary } from '../lib/ui';

export interface QuoteSummaryData {
  partLabel: string;
  partSku: string | null;
  unitPriceUsd: number | null;
  quantity: number;
  brand: string;
  model: string;
  year: string;
  name: string;
  phone: string;
  notes: string;
}

interface QuoteSummaryCardProps {
  data: QuoteSummaryData;
  folio: string | null;
  whatsappHref: string;
  submitted: boolean;
  copied: boolean;
  onCopy: () => void;
  onEdit: () => void;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-ink/10 py-2 last:border-b-0">
      <dt className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
        {label}
      </dt>
      <dd className="text-right text-sm font-semibold text-ink">{value || '—'}</dd>
    </div>
  );
}

/**
 * Tarjeta de la solicitud de cotización: se actualiza en vivo mientras el cliente
 * completa el formulario y queda lista para enviar por WhatsApp.
 */
export function QuoteSummaryCard({
  data,
  folio,
  whatsappHref,
  submitted,
  copied,
  onCopy,
  onEdit,
}: QuoteSummaryCardProps) {
  const equipment = [data.brand, data.model, data.year].filter(Boolean).join(' ');
  const estimatedTotal =
    data.unitPriceUsd !== null && data.partSku ? data.unitPriceUsd * data.quantity : null;

  return (
    <aside aria-label="Resumen de la solicitud de cotización" className="lg:sticky lg:top-24">
      <div className="overflow-hidden rounded-plate border-2 border-ink bg-surface">
        <div className="on-dark flex items-center justify-between gap-3 border-b-2 border-ink bg-ink px-5 py-3.5 text-paper">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber">
              Solicitud de cotización
            </p>
            <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-paper/70">
              {folio ? `Folio ${folio}` : 'Se genera al enviar'}
            </p>
          </div>
          <span
            className={`rounded-plate border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${
              submitted
                ? 'border-amber bg-amber text-ink'
                : 'border-paper/30 bg-transparent text-paper/80'
            }`}
          >
            {submitted ? 'Lista para enviar' : 'Borrador'}
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
              Repuesto o servicio
            </p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-ink">{data.partLabel}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-steel">
              {data.partSku && <span className="tabular-nums">SKU {data.partSku}</span>}
              <span className="tabular-nums">Cantidad: {data.quantity}</span>
            </div>
          </div>

          <dl>
            <SummaryRow label="Equipo" value={equipment} />
            <SummaryRow label="Cliente" value={data.name} />
            <SummaryRow label="Teléfono" value={data.phone} />
          </dl>

          {data.notes.trim() && (
            <div className="rounded-plate border border-ink/10 bg-paper px-3 py-2.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                Notas
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink/85">{data.notes.trim()}</p>
            </div>
          )}

          <div className="flex items-end justify-between gap-3 border-t-2 border-ink/15 pt-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                {estimatedTotal !== null ? 'Estimado referencial' : 'Precio'}
              </p>
              <p className="mt-0.5 font-mono text-2xl font-bold leading-none tabular-nums text-ink">
                {estimatedTotal !== null ? formatPriceUsd(estimatedTotal) : 'A confirmar'}
              </p>
            </div>
            <p className="max-w-[11rem] text-right text-[11px] leading-snug text-steel">
              {estimatedTotal !== null
                ? 'Solo repuesto. Mano de obra y flete se confirman al revisar.'
                : 'Te confirmamos precio y disponibilidad por WhatsApp.'}
            </p>
          </div>

          {submitted ? (
            <div role="status" className="space-y-2.5">
              <p className="flex items-start gap-2 rounded-plate border border-green/25 bg-green-soft px-3 py-2.5 text-[13px] font-semibold leading-snug text-green">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Tu solicitud {folio} está lista. Si no se abrió WhatsApp, usa el botón para
                  enviarla.
                </span>
              </p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btnPrimary} w-full`}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Abrir WhatsApp con mi solicitud
              </a>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onCopy}
                  className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-2 underline-offset-4"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Resumen copiado' : 'Copiar resumen'}
                </button>
                <button
                  type="button"
                  onClick={onEdit}
                  className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-steel underline underline-offset-4 hover:text-ink"
                >
                  Editar solicitud
                </button>
              </div>
            </div>
          ) : (
            <button type="submit" form="quote-form" className={`${btnPrimary} w-full`}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Enviar solicitud por WhatsApp
            </button>
          )}

          <p className="text-[11px] leading-relaxed text-steel">
            Usamos tus datos solo para responder esta cotización. El pago se coordina en el taller
            o por transferencia.
          </p>
        </div>
      </div>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2 px-1 text-[12px] font-bold uppercase tracking-[0.06em] text-steel transition-colors hover:text-ink"
      >
        <MessageCircle className="h-4 w-4 text-amber-deep" aria-hidden="true" />
        ¿Prefieres escribir directo? Abre WhatsApp
      </a>
    </aside>
  );
}
