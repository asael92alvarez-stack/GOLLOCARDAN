import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from '../src/App';
import {
  buildHeadTags,
  getPrerenderPaths,
  getSeoForPath,
  getSitemapEntries,
} from '../src/public/seo';
import { SITE_URL } from '../src/public/site';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');
const HEAD_MARKER = '<!--app-head-->';
const ROOT_MARKER = '<div id="root"></div>';
const BODY_MARKER = '<body class="bg-paper text-ink antialiased">';

if (!fs.existsSync(templatePath)) {
  throw new Error('No existe dist/index.html. Ejecuta "vite build" antes de prerenderizar.');
}

const builtHtml = fs.readFileSync(templatePath, 'utf8');
if (!builtHtml.includes(HEAD_MARKER) || !builtHtml.includes(ROOT_MARKER) || !builtHtml.includes(BODY_MARKER)) {
  throw new Error('dist/index.html no contiene los marcadores esperados para el prerender.');
}

// El HTML base trae title/description genéricos; cada ruta inyecta los suyos.
const baseTemplate = builtHtml
  .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
  .replace(/<meta\s+name="description"[^>]*>\s*/i, '');

function writePage(routePath: string, markup: string, headTags: string): void {
  const page = baseTemplate
    .replace(HEAD_MARKER, () => headTags)
    .replace(ROOT_MARKER, () => `<div id="root">${markup}</div>`)
    .replace(BODY_MARKER, () => `<body class="bg-paper text-ink antialiased" data-prerendered-route="${routePath}">`);

  const outputDir = routePath === '/' ? distDir : path.join(distDir, routePath.replace(/^\//, ''));
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, 'index.html'), page);
}

const buildDate = new Date().toISOString().slice(0, 10);
const routes = getPrerenderPaths();
let rendered = 0;

for (const routePath of routes) {
  // renderToString (no renderToStaticMarkup) conserva los separadores <!-- --> entre
  // nodos de texto adyacentes para que hydrateRoot no detecte diferencias.
  const markup = renderToString(
    <StaticRouter location={routePath}>
      <App />
    </StaticRouter>
  );
  const seo = getSeoForPath(routePath);
  const headTags = buildHeadTags(
    seo,
    routePath === '/'
      ? { preload: [{ href: '/images/hero-cardan.webp', as: 'image', type: 'image/webp' }] }
      : {}
  );
  writePage(routePath, markup, headTags);
  rendered += 1;
}

// El panel de taller es una app cliente autenticada: se prerenderiza solo el cascarón
// con metadatos noindex para que el HTML inicial no exponga el sitio público.
writePage('/panel', '', buildHeadTags(getSeoForPath('/panel')));

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const sitemapEntries = getSitemapEntries();
const sitemapUrls = sitemapEntries
  .map((entry) => {
    const loc = entry.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${entry.path}`;
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${buildDate}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority.toFixed(1)}</priority>`,
      '  </url>',
    ].join('\n');
  })
  .join('\n');

fs.writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`
);

fs.writeFileSync(
  path.join(distDir, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /panel\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

console.log(
  `Prerender completo: ${rendered} rutas públicas + panel, sitemap.xml (${sitemapEntries.length} URLs) y robots.txt.`
);
