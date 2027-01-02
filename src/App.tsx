import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { PublicLayout } from './public/components/PublicLayout';
import { HomePage } from './public/pages/HomePage';
import { CatalogPage } from './public/pages/CatalogPage';
import { PartDetailPage } from './public/pages/PartDetailPage';
import { QuotePage } from './public/pages/QuotePage';
import { DiagnosticPage } from './public/pages/DiagnosticPage';
import { NotFoundPage } from './public/pages/NotFoundPage';

// El panel de taller (auth, Supabase, caja, inventario) se carga solo al entrar a /panel.
const PanelApp = lazy(() => import('./PanelApp'));

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
}

function PanelLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 text-paper">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber">
        Abriendo el panel de taller…
      </p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="catalogo" element={<CatalogPage />} />
          <Route path="catalogo/:categoria" element={<CatalogPage />} />
          <Route path="repuestos/:sku" element={<PartDetailPage />} />
          <Route path="cotizacion" element={<QuotePage />} />
          <Route path="diagnostico" element={<DiagnosticPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route
          path="panel/*"
          element={
            <Suspense fallback={<PanelLoading />}>
              <PanelApp />
            </Suspense>
          }
        />
      </Routes>
    </>
  );
}
