import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Menu, MessageCircle, X } from 'lucide-react';
import { defaultWhatsappUrl } from '../lib/whatsapp';
import { btnPrimary, btnSmall } from '../lib/ui';

const NAV_LINKS = [
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/diagnostico', label: 'Diagnóstico' },
  { to: '/cotizacion', label: 'Cotización' },
];

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return [
    'px-3 py-2 text-[13px] font-bold uppercase tracking-[0.06em] transition-colors',
    isActive
      ? 'text-ink underline decoration-amber decoration-[3px] underline-offset-[10px]'
      : 'text-steel hover:text-ink',
  ].join(' ');
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3" aria-label="Gollo Cardan, ir al inicio">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-plate bg-ink text-lg font-black text-amber"
            aria-hidden="true"
          >
            G
          </span>
          <span className="leading-none">
            <span className="block text-[17px] font-black uppercase tracking-tight text-ink">
              Gollo Cardan
            </span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-steel">
              Taller agrícola · Repuestos
            </span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
          <span className="mx-2 h-5 w-px bg-ink/20" aria-hidden="true" />
          <a
            href="/panel"
            className="px-3 py-2 text-[13px] font-bold uppercase tracking-[0.06em] text-steel transition-colors hover:text-ink"
          >
            Panel de taller
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={defaultWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btnPrimary} ${btnSmall} max-sm:hidden`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Cotizar por WhatsApp
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-plate border-2 border-ink/20 text-ink transition-colors hover:border-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t-2 border-ink bg-paper lg:hidden">
          <nav aria-label="Navegación móvil" className="mx-auto flex max-w-6xl flex-col px-4 py-3 sm:px-6">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `border-b border-ink/10 py-3 text-sm font-bold uppercase tracking-[0.06em] ${
                    isActive ? 'text-ink' : 'text-steel'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <a
              href="/panel"
              className="border-b border-ink/10 py-3 text-sm font-bold uppercase tracking-[0.06em] text-steel"
            >
              Panel de taller
            </a>
            <a
              href={defaultWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btnPrimary} mt-4 w-full`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Cotizar por WhatsApp
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
