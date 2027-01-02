import { Link } from 'react-router';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { siteConfig } from '../site';
import { defaultWhatsappUrl } from '../lib/whatsapp';

const footerHeading = 'font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber';
const footerLink = 'text-sm text-paper/80 transition-colors hover:text-amber';

export function SiteFooter() {
  return (
    <footer className="on-dark border-t-4 border-amber bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="flex items-center gap-3">
            <span
              className="grid h-10 w-10 place-items-center rounded-plate bg-amber text-xl font-black text-ink"
              aria-hidden="true"
            >
              G
            </span>
            <span className="text-xl font-black uppercase tracking-tight">Gollo Cardan</span>
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/75">
            {siteConfig.tagline}. Reparación, fabricación a medida y balanceo de cardanes, con
            repuestos en stock o a pedido para tractores e implementos agrícolas.
          </p>
          <ul className="mt-6 space-y-2.5 text-sm text-paper/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <span>{siteConfig.addressStreet}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <span>{siteConfig.hoursText}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <a href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`} className={footerLink}>
                {siteConfig.phone}
              </a>
            </li>
          </ul>
          <a
            href={defaultWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-plate bg-amber px-4 py-2.5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink transition-colors hover:brightness-95"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Cotizar por WhatsApp
          </a>
        </div>

        <nav aria-label="Catálogo" className="lg:col-span-3">
          <h2 className={footerHeading}>Catálogo</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/catalogo" className={footerLink}>
                Todos los repuestos
              </Link>
            </li>
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <Link to={`/catalogo/${category.id}`} className={footerLink}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Taller" className="lg:col-span-3">
          <h2 className={footerHeading}>Taller</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/diagnostico" className={footerLink}>
                Diagnóstico de cardán
              </Link>
            </li>
            <li>
              <Link to="/cotizacion" className={footerLink}>
                Pedir cotización
              </Link>
            </li>
            <li>
              <a href="/panel" className={footerLink}>
                Panel de taller
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 font-mono text-[11px] uppercase tracking-[0.1em] text-paper/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© Gollo Cardan · RIF {siteConfig.rif}</span>
          <span>{siteConfig.warrantyText}</span>
        </div>
      </div>
    </footer>
  );
}
