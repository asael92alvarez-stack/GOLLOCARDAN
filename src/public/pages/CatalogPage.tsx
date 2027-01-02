import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { AlertTriangle, MessageCircle, RotateCcw, Search, X } from 'lucide-react';
import {
  AVAILABILITY,
  CATEGORIES,
  PARTS,
  filterParts,
  getAllBrands,
  getCategory,
  getCategoryParts,
  type Availability,
} from '../data/catalog';
import { usePageMeta } from '../lib/usePageMeta';
import { whatsappUrl } from '../lib/whatsapp';
import { btnInk, btnOutline, eyebrow, inputClass, labelClass } from '../lib/ui';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PartCard } from '../components/PartCard';

function chipClass(active: boolean): string {
  return [
    'rounded-plate border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors',
    active
      ? 'border-ink bg-ink text-paper'
      : 'border-ink/20 bg-paper text-ink hover:border-ink',
  ].join(' ');
}

export function CatalogPage() {
  const { categoria } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const routeCategory = categoria ? getCategory(categoria) : undefined;
  const unknownCategory = Boolean(categoria) && !routeCategory;
  const queryCategoryId = searchParams.get('categoria') ?? '';
  const activeCategory = routeCategory ?? (queryCategoryId ? getCategory(queryCategoryId) : undefined);

  const q = searchParams.get('q') ?? '';
  const brand = searchParams.get('marca') ?? '';
  const rawAvailability = searchParams.get('estado') ?? '';
  const availability = rawAvailability in AVAILABILITY ? (rawAvailability as Availability) : '';

  usePageMeta(routeCategory ? `/catalogo/${routeCategory.id}` : '/catalogo');

  const brands = useMemo(() => getAllBrands(), []);
  const scopedTotal = activeCategory ? getCategoryParts(activeCategory.id).length : PARTS.length;

  const results = useMemo(
    () => filterParts({ q, categoryId: activeCategory?.id, brand, availability }),
    [q, activeCategory?.id, brand, availability]
  );

  const hasActiveFilters = Boolean(q || brand || availability || (!routeCategory && queryCategoryId));

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const fallbackWhatsapp = whatsappUrl(
    `Hola Gollo Cardan, busco un repuesto que no encontré en el catálogo${
      q ? `: "${q}"` : '.'
    } ¿Me pueden ayudar a ubicarlo?`
  );

  const resultLabel =
    results.length === scopedTotal
      ? `${results.length} ${results.length === 1 ? 'repuesto' : 'repuestos'}`
      : `Mostrando ${results.length} de ${scopedTotal} repuestos`;

  return (
    <>
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Catálogo', to: routeCategory ? '/catalogo' : undefined },
              ...(routeCategory ? [{ label: routeCategory.name }] : []),
            ]}
          />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className={`${eyebrow} text-amber-deep`}>
                {routeCategory ? 'Familia de repuesto' : 'Catálogo'}
              </p>
              <h1 className="mt-2 text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
                {routeCategory ? routeCategory.name : 'Repuestos para maquinaria agrícola'}
              </h1>
              <p className="mt-3 text-pretty text-sm leading-relaxed text-steel sm:text-base">
                {routeCategory
                  ? routeCategory.intro
                  : 'Crucetas, cardanes, transmisiones, rodamientos e insumos de taller. Filtra por marca o disponibilidad y pide tu cotización con los datos de tu equipo.'}
              </p>
            </div>
            {routeCategory && (
              <Link
                to="/catalogo"
                className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-[3px] underline-offset-4"
              >
                Ver todas las familias
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        {unknownCategory ? (
          <div className="rounded-plate border-2 border-dashed border-ink/30 bg-surface px-6 py-14 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-deep" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-black uppercase tracking-tight text-ink">
              No encontramos esa familia de repuestos
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-steel">
              Revisa el catálogo completo o escríbenos por WhatsApp y te ayudamos a ubicar la
              pieza.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/catalogo" className={btnInk}>
                Ir al catálogo
              </Link>
              <a
                href={fallbackWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={btnOutline}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Preguntar por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* Filters */}
            <div className="rounded-plate border-2 border-ink bg-surface p-4 sm:p-5">
              <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-5">
                  <label htmlFor="catalog-search" className={labelClass}>
                    Buscar repuesto
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
                      aria-hidden="true"
                    />
                    <input
                      id="catalog-search"
                      type="search"
                      autoComplete="off"
                      value={q}
                      onChange={(event) => updateParam('q', event.target.value)}
                      placeholder="Pieza, marca, modelo o número OEM…"
                      className={`${inputClass} pl-9 pr-10`}
                    />
                    {q && (
                      <button
                        type="button"
                        onClick={() => updateParam('q', '')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-steel transition-colors hover:text-ink"
                        aria-label="Limpiar búsqueda"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label htmlFor="catalog-brand" className={labelClass}>
                    Marca compatible
                  </label>
                  <select
                    id="catalog-brand"
                    value={brand}
                    onChange={(event) => updateParam('marca', event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Todas las marcas</option>
                    {brands.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset className="lg:col-span-4">
                  <legend className={labelClass}>Disponibilidad</legend>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={availability === ''}
                      onClick={() => updateParam('estado', '')}
                      className={chipClass(availability === '')}
                    >
                      Todas
                    </button>
                    {(Object.keys(AVAILABILITY) as Availability[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={availability === key}
                        onClick={() => updateParam('estado', availability === key ? '' : key)}
                        className={chipClass(availability === key)}
                      >
                        {AVAILABILITY[key].label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>

              {!routeCategory && (
                <fieldset className="mt-4 border-t border-ink/10 pt-4">
                  <legend className={labelClass}>Familia</legend>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={!queryCategoryId}
                      onClick={() => updateParam('categoria', '')}
                      className={chipClass(!queryCategoryId)}
                    >
                      Todas
                    </button>
                    {CATEGORIES.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={queryCategoryId === category.id}
                        onClick={() =>
                          updateParam('categoria', queryCategoryId === category.id ? '' : category.id)
                        }
                        className={chipClass(queryCategoryId === category.id)}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>

            {/* Results header */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p
                aria-live="polite"
                className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-steel"
              >
                {resultLabel}
                {brand ? ` · ${brand}` : ''}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-2 underline-offset-4"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Limpiar filtros
                </button>
              )}
            </div>

            {results.length > 0 ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((part) => (
                  <PartCard key={part.sku} part={part} />
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-plate border-2 border-dashed border-ink/30 bg-surface px-6 py-14 text-center">
                <AlertTriangle className="mx-auto h-8 w-8 text-amber-deep" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-black uppercase tracking-tight text-ink">
                  Sin resultados con esos filtros
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-steel">
                  Prueba con otra medida, marca o número OEM. Si no aparece, escríbenos y lo
                  ubicamos por ti.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={clearFilters} className={btnInk}>
                    Limpiar filtros
                  </button>
                  <a
                    href={fallbackWhatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnOutline}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Preguntar por WhatsApp
                  </a>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
