import { Link } from 'react-router';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { defaultWhatsappUrl } from '../lib/whatsapp';
import { btnInk, btnOutline, eyebrow } from '../lib/ui';

export function NotFoundPage() {
  usePageMeta('/404');

  return (
    <section className="relative overflow-hidden">
      <div className="blueprint-grid absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <p className="font-mono text-6xl font-black tracking-tighter text-ink sm:text-8xl">404</p>
        <p className={`${eyebrow} mt-4 text-amber-deep`}>Página no encontrada</p>
        <h1 className="mt-3 text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl">
          Esta página no está en el taller
        </h1>
        <p className="mx-auto mt-3 max-w-md text-pretty text-sm leading-relaxed text-steel sm:text-base">
          Revisa la dirección o vuelve al catálogo de repuestos. Si buscabas una pieza, escríbenos
          por WhatsApp y la ubicamos por ti.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/catalogo" className={btnInk}>
            Ir al catálogo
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
    </section>
  );
}
