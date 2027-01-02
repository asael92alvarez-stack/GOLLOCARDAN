import { CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { AVAILABILITY, type Availability } from '../data/catalog';

const badgeStyles: Record<Availability, string> = {
  stock: 'border-green/25 bg-green-soft text-green',
  pedido: 'border-amber/50 bg-amber-soft text-amber-deep',
  remanufacturado: 'border-ink/25 bg-surface text-ink',
};

export function AvailabilityBadge({
  availability,
  className = '',
}: {
  availability: Availability;
  className?: string;
}) {
  const meta = AVAILABILITY[availability];
  const Icon = availability === 'stock' ? CheckCircle2 : availability === 'pedido' ? Clock : RefreshCw;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-plate border px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] ${badgeStyles[availability]} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
