import { useEffect } from 'react';
import { DEFAULT_OG_IMAGE, getJsonLdText, getSeoForPath } from '../seo';

function upsertMeta(attribute: 'name' | 'property', key: string, content: string | null): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (content === null) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function upsertJsonLd(nodes: Record<string, unknown>[]): void {
  const existing = document.getElementById('seo-jsonld');
  if (nodes.length === 0) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = 'seo-jsonld';
  script.type = 'application/ld+json';
  script.textContent = getJsonLdText(nodes);
  if (!existing) document.head.appendChild(script);
}

/**
 * Mantiene title, meta descripción, Open Graph, canonical y datos estructurados
 * sincronizados en la navegación del cliente. En el build, `scripts/prerender.tsx`
 * inyecta exactamente estas mismas etiquetas en el HTML estático.
 */
export function usePageMeta(path: string = '/'): void {
  useEffect(() => {
    const seo = getSeoForPath(path);
    const image = seo.ogImage ?? DEFAULT_OG_IMAGE;

    document.title = seo.title;
    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots ?? null);
    upsertCanonical(seo.canonical);

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', seo.canonical);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', image);

    upsertJsonLd(seo.jsonLd);
  }, [path]);
}
