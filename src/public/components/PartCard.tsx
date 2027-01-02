import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import {
  formatPriceUsd,
  getCategory,
  type CatalogPart,
} from '../data/catalog';
import { AvailabilityBadge } from './AvailabilityBadge';

export function PartCard({ part }: { part: CatalogPart }) {
  const category = getCategory(part.categoryId);
  const detailPath = `/repuestos/${part.sku}`;
  const extraBrands = part.brands.length - 3;

  return (
    <article className="flex h-full flex-col rounded-plate border border-ink/15 bg-surface transition-colors duration-150 hover:border-ink/60">
      <div className="relative block aspect-[4/3] overflow-hidden rounded-t-plate bg-ink">
        <Link to={detailPath} tabIndex={-1} aria-hidden="true">
          <img
            src={category?.image ?? '/images/part-cardan.webp'}
            alt={category?.imageAlt ?? part.name}
            width={1024}
            height={1024}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
          />
        </Link>
        <AvailabilityBadge availability={part.availability} className="absolute left-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-steel">
          <span>{category?.name}</span>
          <span className="tabular-nums">SKU {part.sku}</span>
        </div>

        <h3 className="text-pretty text-[17px] font-bold leading-snug tracking-tight text-ink">
          <Link to={detailPath} className="decoration-2 underline-offset-4 hover:underline">
            {part.name}
          </Link>
        </h3>

        <p className="line-clamp-2 text-sm leading-relaxed text-steel">{part.summary}</p>

        <ul className="flex flex-wrap gap-1.5" aria-label="Marcas compatibles">
          {part.brands.slice(0, 3).map((brand) => (
            <li
              key={brand}
              className="rounded-plate border border-ink/15 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-steel"
            >
              {brand}
            </li>
          ))}
          {extraBrands > 0 && (
            <li className="rounded-plate border border-ink/15 px-2 py-0.5 font-mono text-[10px] font-medium text-steel">
              +{extraBrands}
            </li>
          )}
        </ul>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-ink/10 pt-3">
          <div>
            <p className="font-mono text-lg font-bold leading-none tabular-nums text-ink">
              {formatPriceUsd(part.priceUsd)}
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-steel">
              {part.priceUsd !== null ? `USD / ${part.unit}` : 'Precio a confirmar'}
            </p>
          </div>
          <Link
            to={`/cotizacion?repuesto=${encodeURIComponent(part.sku)}`}
            className="inline-flex items-center gap-1.5 rounded-plate bg-ink px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-paper transition-colors hover:bg-graphite"
          >
            Cotizar
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
