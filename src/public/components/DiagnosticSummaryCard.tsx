import { Check, CheckCircle2, Copy, Paperclip, Send } from 'lucide-react';
import { btnPrimary } from '../lib/ui';

export interface DiagnosticSummaryData {
  brand: string;
  model: string;
  year: string;
  symptom: string;
  description: string;
  mediaName: string | null;
  name: string;
  phone: string;
}

interface DiagnosticSummaryCardProps {
  data: DiagnosticSummaryData;
  folio: string | null;
  whatsappHref: string;
  submitted: boolean;
  copied: boolean;
  shareNote: string;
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

/** Ficha de diagnóstico que resume el síntoma y el equipo antes de enviarlo por WhatsApp. */
export function DiagnosticSummaryCard({
  data,
  folio,
  whatsappHref,
  submitted,
  copied,
  shareNote,
  onCopy,
  onEdit,
}: DiagnosticSummaryCardProps) {
  const equipment = [data.brand, data.model, data.year].filter(Boolean).join(' ');

  return (
    <aside aria-label="Ficha de diagnóstico" className="rounded-plate border-2 border-ink bg-surface">
      <div className="on-dark flex items-center justify-between gap-3 border-b-2 border-ink bg-ink px-5 py-3.5 text-paper">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber">
            Ficha de diagnóstico
          </p>
          <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-paper/70">
            {folio ? `Folio ${folio}` : 'Se genera al enviar'}
          </p>
        </div>
        <span
          className={`rounded-plate border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${
            submitted ? 'border-amber bg-amber text-ink' : 'border-paper/30 text-paper/80'
          }`}
        >
          {submitted ? 'Lista para enviar' : 'Borrador'}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <dl>
          <SummaryRow label="Equipo" value={equipment} />
          <SummaryRow label="Síntoma" value={data.symptom} />
          <SummaryRow label="Cliente" value={data.name} />
          <SummaryRow label="Teléfono" value={data.phone} />
        </dl>

        {data.description.trim() && (
          <div className="rounded-plate border border-ink/10 bg-paper px-3 py-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
              Detalle
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink/85">{data.description.trim()}</p>
          </div>
        )}

        <p className="flex items-center gap-2 rounded-plate border border-ink/10 bg-paper px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-steel">
          <Paperclip className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {data.mediaName ? `Adjunto: ${data.mediaName}` : 'Sin foto ni video adjunto'}
        </p>

        {submitted ? (
          <div role="status" className="space-y-2.5">
            <p className="flex items-start gap-2 rounded-plate border border-green/25 bg-green-soft px-3 py-2.5 text-[13px] font-semibold leading-snug text-green">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {shareNote ||
                  `Ficha ${folio} lista. Si no se abrió WhatsApp, ábrela con el botón y envía el mensaje.`}
              </span>
            </p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btnPrimary} w-full`}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Abrir WhatsApp con mi diagnóstico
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
                Editar ficha
              </button>
            </div>
          </div>
        ) : (
          <button type="submit" form="diagnostic-form" className={`${btnPrimary} w-full`}>
            <Send className="h-4 w-4" aria-hidden="true" />
            Enviar diagnóstico por WhatsApp
          </button>
        )}

        <p className="text-[11px] leading-relaxed text-steel">
          La foto o el video se comparte directamente desde tu dispositivo. Si tu navegador no lo
          permite, adjúntalo en el chat de WhatsApp al enviar el mensaje.
        </p>
      </div>
    </aside>
  );
}
