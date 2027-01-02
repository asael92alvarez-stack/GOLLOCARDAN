import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import './index.css';

const container = document.getElementById('root')!;
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

// Las rutas públicas se prerenderizan en build (scripts/prerender.tsx). Solo hidratamos
// cuando el HTML servido corresponde exactamente a la ruta actual y no hay query string
// (p. ej. /catalogo?q=… o /cotizacion?repuesto=… se montan en cliente).
const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
const prerenderedRoute = document.body.dataset.prerenderedRoute;
const canHydrate =
  container.hasChildNodes() && prerenderedRoute === normalizedPath && !window.location.search;

if (canHydrate) {
  hydrateRoot(container, app);
} else {
  container.replaceChildren();
  createRoot(container).render(app);
}
