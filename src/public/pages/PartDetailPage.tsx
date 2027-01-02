import { Link, useParams } from 'react-router';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  AVAILABILITY,
  formatPriceUsd,
  getCategory,
  getPart,
  getRelatedParts,
} from '../data/catalog';
import { siteConfig } from '../site';
import { usePageMeta } from '../lib/usePageMeta';
import { buildPartWhatsappText, whatsappUrl } from '../lib/whatsapp';
import { btnInk, btnOutline, eyebrow, sectionTitle } from '../lib/ui';
import { AvailabilityBadge } from '../components/AvailabilityBadge';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PartCard } from '../components/PartCard';

export function PartDetailPage() {
  const { sku } = useParams();
  const part = sku ? getPart(decodeURIComponent(sku)) : undefined;
  usePageMeta(part ? `/repuestos/${part.sku}` : '/repuestos/desconocido');

  if (!part) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className={`${eyebrow} text-amber-deep`}>Catálogo</p>
        <h1 className="mt-3 text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl">
          No encontramos ese repuesto
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-steel sm:text-base">
          La pieza pudo cambiar de SKU o estar fuera del catálogo en línea. Revisa el catálogo
          completo o escríbenos por WhatsApp con la medida o el número de parte.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/catalogo" className={btnInk}>
            Ver el catálogo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={whatsappUrl('Hola Gollo Cardan, busco un repuesto que no encontré en el catálogo.')}
            target="_blank"
            rel="noopener noreferrer"
            className={btnOutline}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Preguntar por WhatsApp
          </a>
        </div>
      </section>
    );
  }

  const category = getCategory(part.categoryId);
  const availability = AVAILABILITY[part.availability];
  const related = getRelatedParts(part);
  const quoteHref = `/cotizacion?repuesto=${encodeURIComponent(part.sku)}`;
  const waHref = whatsappUrl(buildPartWhatsappText(part.name, part.sku));

  return (
    <>
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Catálogo', to: '/catalogo' },
              ...(category ? [{ label: category.name, to: `/catalogo/${category.id}` }] : []),
              { label: part.name },
            ]}
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Visual + details */}
          <div className="lg:col-span-7">
            <figure className="overflow-hidden rounded-plate border-2 border-ink bg-ink">
              <img
                src={category?.image ?? '/images/part-cardan.webp'}
                alt={category?.imageAlt ?? part.name}
                width={1024}
                height={1024}
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink bg-surface px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-steel">
                <span className="tabular-nums text-ink">SKU {part.sku}</span>
                <span>{part.brands.slice(0, 3).join(' · ')}</span>
              </figcaption>
            </figure>

            <div className="mt-8">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                Descripción
              </h2>
              <p className="mt-3 text-pretty text-[15px] leading-relaxed text-ink/85 sm:text-base">
                {part.description}
              </p>
            </div>

            <div className="mt-8">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                Ficha técnica
              </h2>
              <dl className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-plate border border-ink/15 bg-ink/10 sm:grid-cols-2">
                {part.specs.map((spec) => (
                  <div key={spec.label} className="bg-surface px-4 py-3">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                      {spec.label}
                    </dt>
                    <dd className="mt-1 text-sm font-bold tabular-nums text-ink">{spec.value}</dd>
                  </div>
                ))}
                <div className="bg-surface px-4 py-3">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                    Disponibilidad
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-ink">{availability.label}</dd>
                </div>
                <div className="bg-surface px-4 py-3">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-steel">
                    Unidad de venta
                  </dt>
                  <dd className="mt-1 text-sm font-bold capitalize text-ink">{part.unit}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Sticky quote card */}
          <div className="lg:col-span-5">
            <div className="flex flex-col gap-4 rounded-plate border-2 border-ink bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {category ? (
                  <Link
                    to={`/catalogo/${category.id}`}
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-deep hover:underline"
                  >
                    {category.name}
                  </Link>
                ) : (
                  <span />
                )}
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] tabular-nums text-steel">
                  SKU {part.sku}
                </span>
              </div>

              <h1 className="text-balance text-2xl font-black leading-[1.05] tracking-[-0.02em] text-ink sm:text-[30px]">
                {part.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <AvailabilityBadge availability={part.availability} />
                <span className="text-[13px] leading-snug text-steel">{availability.description}</span>
              </div>

              <div className="border-y border-ink/10 py-4">
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-mono text-3xl font-bold tabular-nums text-ink">
                    {formatPriceUsd(part.priceUsd)}
                  </span>
                  {part.priceUsd !== null && (
                    <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-steel">
                      USD / {part.unit}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-steel">
                  Precio referencial en USD. El pago en bolívares se calcula a la tasa BCV del día
                  al confirmar la cotización.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link to={quoteHref} className={`${btnInk} w-full`}>
                  Pedir cotización con datos del vehículo
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btnOutline} w-full`}
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Consultar por WhatsApp
                </a>
              </div>

              <ul className="space-y-2 border-t border-ink/10 pt-4 text-[13px] leading-snug text-steel">
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-deep" aria-hidden="true" />
                  <span>{siteConfig.warrantyText}</span>
                </li>
                <li className="flex gap-2">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-deep" aria-hidden="true" />
                  <span>Diagnóstico, montaje y balanceo en taller</span>
                </li>
                <li className="flex gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-deep" aria-hidden="true" />
                  <span>Respuesta por WhatsApp en horario de taller</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Compatibility */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-plate border border-ink/15 bg-surface p-5">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
              Equipos compatibles
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Marcas compatibles">
              {part.brands.map((item) => (
                <li
                  key={item}
                  className="rounded-plate border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink"
                >
                  {item}
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink/85">
              {part.applications.map((application) => (
                <li key={application} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green" aria-hidden="true" />
                  <span>{application}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-plate border border-ink/15 bg-surface p-5">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
              Referencias OEM
            </h2>
            <ul className="mt-3 space-y-2">
              {part.oem.map((reference) => (
                <li
                  key={reference}
                  className="rounded-plate border border-ink/15 bg-paper px-3 py-2 font-mono text-sm font-semibold tabular-nums text-ink"
                >
                  {reference}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] leading-relaxed text-steel">
              Referencias de equivalencia. Confirma la medida de tu pieza o el número de parte al
              pedir la cotización.
            </p>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && category && (
          <div className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={`${eyebrow} text-amber-deep`}>Misma familia</p>
                <h2 className={`${sectionTitle} mt-2 text-[26px] sm:text-3xl lg:text-4xl`}>
                  Más de {category.name}
                </h2>
              </div>
              <Link
                to={`/catalogo/${category.id}`}
                className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-[3px] underline-offset-4"
              >
                Ver la familia
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {related.map((item) => (
                <PartCard key={item.sku} part={item} />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
