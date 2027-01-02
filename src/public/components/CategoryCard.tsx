import { Link } from 'react-router';
import { ArrowUpRight, CircleDot, Cog, Disc3, Flame, Wrench } from 'lucide-react';
import {
  getCategoryCount,
  type CatalogCategory,
  type CategoryIcon,
} from '../data/catalog';

const iconByCategory: Record<CategoryIcon, typeof Wrench> = {
  cross: CircleDot,
  shaft: Cog,
  pto: Wrench,
  bearing: Disc3,
  consumables: Flame,
};

export function CategoryCard({ category }: { category: CatalogCategory }) {
  const Icon = iconByCategory[category.icon];
  const count = getCategoryCount(category.id);
  return (
    <article className="group flex h-full flex-col rounded-plate border border-ink/15 bg-surface transition-colors duration-150 hover:border-ink/60">
      <Link to={`/catalogo/${category.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[16/9] overflow-hidden rounded-t-plate bg-ink">
          <img
            src={category.image}
            alt={category.imageAlt}
            width={1024}
            height={576}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-plate bg-amber text-ink">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="text-[17px] font-bold leading-tight tracking-tight text-ink">
              {category.name}
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-steel">{category.short}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">
            <span className="tabular-nums text-steel">{count} repuestos</span>
            <span className="inline-flex items-center gap-1 text-ink">
              Ver familia
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
