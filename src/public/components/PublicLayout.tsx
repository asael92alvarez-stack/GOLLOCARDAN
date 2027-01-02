import { Outlet, useLocation } from 'react-router';
import { MessageCircle } from 'lucide-react';
import { defaultWhatsappUrl } from '../lib/whatsapp';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

// En los formularios ya hay acciones de WhatsApp propias; ocultamos el botón flotante
// para que no tape campos en pantallas pequeñas.
const FORM_PATHS = new Set(['/cotizacion', '/diagnostico']);

export function PublicLayout() {
  const { pathname } = useLocation();
  const showFloatingWhatsApp = !FORM_PATHS.has(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      {showFloatingWhatsApp && (
        <a
          href={defaultWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Escribir a Gollo Cardan por WhatsApp"
          title="Cotizar por WhatsApp"
          className="fixed bottom-5 right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber text-ink ring-2 ring-ink shadow-[0_10px_30px_rgba(17,20,24,0.35)] transition-transform hover:scale-105 lg:bottom-8 lg:right-8"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
