import { Link } from 'react-router';
import {
  ArrowRight,
  ArrowUpRight,
  Cog,
  Flame,
  MessageCircle,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { CATEGORIES, getFeaturedParts } from '../data/catalog';
import { usePageMeta } from '../lib/usePageMeta';
import { defaultWhatsappUrl } from '../lib/whatsapp';
import { btnInk, btnOutline, btnPrimary, eyebrow, sectionTitle } from '../lib/ui';
import { PartSearchBar } from '../components/PartSearchBar';
import { CategoryCard } from '../components/CategoryCard';
import { PartCard } from '../components/PartCard';

const CAPABILITIES = [
  {
    icon: Flame,
    title: 'Soldadura agrícola',
    text: 'Reparación de piezas, estructuras y aperos en acero.',
  },
  {
    icon: Cog,
    title: 'Tornería de precisión',
    text: 'Ejes, bujes y piezas a medida hechas en torno.',
  },
  {
    icon: RefreshCw,
    title: 'Balanceo de cardanes',
    text: 'Ejes armados y balanceados para trabajar sin vibración.',
  },
  {
    icon: Truck,
    title: 'Repuestos y despacho',
    text: 'Piezas en stock o a pedido, con entrega coordinada.',
  },
];

const STEPS = [
  {
    title: 'Diagnóstico en taller',
    text: 'Revisamos la pieza, la cruceta y los yugos para confirmar la falla antes de cotizar.',
  },
  {
    title: 'Cotización clara',
    text: 'Te enviamos precio, disponibilidad y tiempo de entrega por WhatsApp.',
  },
  {
    title: 'Reparación o fabricación',
    text: 'Soldadura, tornería y balanceo dinámico, con piezas nuevas donde hace falta.',
  },
  {
    title: 'Entrega y garantía',
    text: 'Probamos la pieza en taller y la entregamos con garantía de mano de obra.',
  },
];

export function HomePage() {
  usePageMeta('/');
  const featured = getFeaturedParts();

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-ink">
        <div className="blueprint-grid absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className={`${eyebrow} flex items-center gap-2 text-amber-deep`}>
                <span className="inline-block h-2 w-2 bg-amber" aria-hidden="true" />
                Taller agrícola · Cardanes · Tornería · Soldadura
              </p>
              <h1 className="mt-4 text-balance text-[42px] font-black uppercase leading-[0.92] tracking-[-0.03em] text-ink sm:text-6xl lg:text-7xl">
                Cardanes que aguantan la cosecha.
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-steel sm:text-lg">
                Reparamos, fabricamos y balanceamos cardanes y transmisiones para maquinaria
                agrícola. Repuestos en stock y a pedido, con diagnóstico en taller y trato directo
                por WhatsApp.
              </p>

              <div className="mt-7 max-w-xl">
                <PartSearchBar />
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/diagnostico" className={btnInk}>
                  Diagnóstico de cardán
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={defaultWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={btnOutline}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="relative overflow-hidden rounded-plate border-2 border-ink bg-ink">
                <img
                  src="/images/hero-cardan.webp"
                  alt="Cardán agrícola armado con cruzetas y tubo telescópico sobre la mesa de trabajo del taller"
                  width={1344}
                  height={756}
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="absolute bottom-3 left-3 right-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-plate bg-surface/95 px-3 py-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-steel">
                    Servicio de taller
                  </span>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink">
                    Cardán Serie 6 · 1.000 RPM · Balanceado
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section aria-label="Servicios del taller" className="border-b-2 border-ink bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-ink/10 px-4 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4 lg:divide-x">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex gap-3 py-5 sm:px-4 sm:first:pl-0 lg:first:pl-0">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-plate bg-amber text-ink">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-ink">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-steel">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CATEGORIES */}
      <section aria-labelledby="categorias-title" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`${eyebrow} text-amber-deep`}>Catálogo</p>
            <h2 id="categorias-title" className={`${sectionTitle} mt-2`}>
              Explora por familia de repuesto
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-1.5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-[3px] underline-offset-4"
          >
            Ver todo el catálogo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
          <article className="on-dark flex flex-col justify-between gap-6 rounded-plate bg-ink p-6 text-paper">
            <div>
              <p className={`${eyebrow} text-amber`}>Servicio de taller</p>
              <h3 className="mt-3 text-balance text-2xl font-black uppercase leading-[0.95] tracking-[-0.01em]">
                ¿No sabes qué pieza necesitas?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-paper/75">
                Cuéntanos el síntoma y el equipo que usas. Lo revisamos en taller y te decimos
                exactamente qué repuesto o reparación corresponde.
              </p>
            </div>
            <Link
              to="/diagnostico"
              className="inline-flex items-center gap-2 self-start rounded-plate bg-amber px-4 py-2.5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink transition-colors hover:brightness-95"
            >
              Iniciar diagnóstico
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </div>
      </section>

      {/* FEATURED PARTS */}
      <section aria-labelledby="destacados-title" className="border-y-2 border-ink bg-paper-deep/70">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${eyebrow} text-amber-deep`}>En mostrador</p>
              <h2 id="destacados-title" className={`${sectionTitle} mt-2`}>
                Repuestos destacados
              </h2>
            </div>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink underline decoration-amber decoration-[3px] underline-offset-4"
            >
              Ver los 18 repuestos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((part) => (
              <PartCard key={part.sku} part={part} />
            ))}
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.08em] text-steel">
            Precios referenciales en USD · el pago en bolívares se calcula a la tasa BCV del día
          </p>
        </div>
      </section>

      {/* PROCESS */}
      <section aria-labelledby="proceso-title" className="on-dark border-b-2 border-ink bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-plate border border-paper/15">
              <img
                src="/images/taller-soldadura.webp"
                alt="Soldador del taller reparando un eje cardán con soldadura de arco"
                width={1152}
                height={864}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className={`${eyebrow} text-amber`}>Cómo trabajamos</p>
            <h2 id="proceso-title" className={`${sectionTitle} mt-2`}>
              Del síntoma a la pieza en cuatro pasos
            </h2>
            <ol className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {STEPS.map((step, index) => (
                <li key={step.title} className="border-t border-paper/15 pt-4">
                  <span className="font-mono text-xs font-semibold tracking-[0.16em] text-amber">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-1 text-base font-bold uppercase tracking-wide text-paper">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-paper/70">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* DIAGNOSTIC CTA */}
      <section aria-labelledby="cta-title" className="border-b-2 border-ink bg-amber">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/75">
              Servicio de taller
            </p>
            <h2
              id="cta-title"
              className="mt-2 text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl"
            >
              ¿Vibra, golpea o cruje el cardán?
            </h2>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-ink/80 sm:text-base">
              Cuéntanos el síntoma y el equipo. Te decimos qué revisar y lo coordinamos en el
              taller. Si puedes, agrega una foto o un video corto.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/diagnostico" className={btnInk}>
              Hacer mi diagnóstico
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={defaultWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btnPrimary} border-2 border-ink`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* PANEL ACCESS */}
      <section aria-labelledby="panel-title" className="bg-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-steel">
              Uso interno
            </p>
            <h2 id="panel-title" className="mt-1 text-lg font-black uppercase tracking-tight text-ink">
              ¿Trabajas en el taller?
            </h2>
            <p className="text-sm leading-relaxed text-steel">
              Cotizaciones, órdenes, inventario y caja están en el panel privado.
            </p>
          </div>
          <a href="/panel" className={`${btnOutline} self-start sm:self-auto`}>
            Entrar al panel
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
