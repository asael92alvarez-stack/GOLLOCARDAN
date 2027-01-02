import {
  CATEGORIES,
  PARTS,
  getCategory,
  getCategoryParts,
  getPart,
  type CatalogPart,
} from './data/catalog';
import { siteConfig, SITE_URL } from './site';

export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;

export interface RouteSeo {
  title: string;
  description: string;
  canonical: string;
  robots?: string;
  ogImage?: string;
  jsonLd: Record<string, unknown>[];
}

type JsonLdNode = Record<string, unknown>;

function absoluteUrl(path: string): string {
  if (path === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
}

const STORE_ID = `${SITE_URL}/#taller`;
const WEBSITE_ID = `${SITE_URL}/#website`;

function storeNode(): JsonLdNode {
  return {
    '@type': 'AutoPartsStore',
    '@id': STORE_ID,
    name: siteConfig.name,
    alternateName: 'Gollo Cardan — Panel de Taller y Repuestos',
    description: siteConfig.description,
    url: `${SITE_URL}/`,
    image: DEFAULT_OG_IMAGE,
    logo: `${SITE_URL}/favicon.svg`,
    telephone: siteConfig.phone,
    priceRange: '$$',
    currenciesAccepted: 'USD, VES',
    paymentAccepted: 'Efectivo, Pago Móvil, Transferencia',
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteConfig.addressStreet,
      addressCountry: siteConfig.addressCountry,
    },
    areaServed: { '@type': 'Country', name: 'Venezuela' },
    openingHoursSpecification: siteConfig.openingHours.map((entry) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: entry.days,
      opens: entry.opens,
      closes: entry.closes,
    })),
    makesOffer: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Reparación y balanceo de cardanes',
          description:
            'Reparación, fabricación a medida y balanceo dinámico de cardanes y transmisiones agrícolas.',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Soldadura agrícola y tornería',
          description: 'Soldadura de piezas agrícolas y tornería de precisión en taller.',
        },
      },
    ],
  };
}

function websiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: siteConfig.name,
    inLanguage: 'es-VE',
    publisher: { '@id': STORE_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/catalogo?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

function breadcrumbNode(items: { name: string; path: string }[]): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

function itemListNode(parts: CatalogPart[], name: string): JsonLdNode {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: parts.length,
    itemListElement: parts.map((part, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(`/repuestos/${part.sku}`),
      name: part.name,
    })),
  };
}

function productNode(part: CatalogPart): JsonLdNode {
  const category = getCategory(part.categoryId);
  const offer: JsonLdNode = {
    '@type': 'Offer',
    url: absoluteUrl(`/repuestos/${part.sku}`),
    priceCurrency: 'USD',
    availability: category ? availabilityUrl(part) : 'https://schema.org/InStock',
    seller: { '@id': STORE_ID },
  };
  if (part.priceUsd !== null) {
    offer.price = part.priceUsd;
  }
  if (part.availability === 'remanufacturado') {
    offer.itemCondition = 'https://schema.org/RefurbishedCondition';
  }
  return {
    '@type': 'Product',
    name: part.name,
    sku: part.sku,
    description: part.summary,
    category: category?.name,
    image: absoluteUrl(category?.image ?? DEFAULT_OG_IMAGE),
    brand: { '@type': 'Brand', name: part.brands[0] ?? siteConfig.name },
    offers: offer,
    additionalProperty: part.specs.map((spec) => ({
      '@type': 'PropertyValue',
      name: spec.label,
      value: spec.value,
    })),
  };
}

function availabilityUrl(part: CatalogPart): string {
  switch (part.availability) {
    case 'pedido':
      return 'https://schema.org/PreOrder';
    case 'remanufacturado':
    case 'stock':
    default:
      return 'https://schema.org/InStock';
  }
}

export function getSeoForPath(rawPath: string): RouteSeo {
  const path = normalizePathname(rawPath.split('?')[0] ?? rawPath);
  const segments = path.split('/').filter(Boolean);

  if (path === '/') {
    return {
      title: 'Gollo Cardan | Cardanes, transmisiones y repuestos agrícolas',
      description:
        'Taller de soldadura agrícola y tornería: cardanes, transmisiones, crucetas y repuestos en stock o a pedido. Diagnóstico en taller y cotización por WhatsApp.',
      canonical: `${SITE_URL}/`,
      jsonLd: [storeNode(), websiteNode()],
    };
  }

  if (path === '/catalogo') {
    return {
      title: 'Catálogo de repuestos agrícolas | Gollo Cardan',
      description:
        'Crucetas, cardanes completos, transmisiones TDF, rodamientos e insumos para maquinaria agrícola. Consulta disponibilidad y cotiza por WhatsApp.',
      canonical: absoluteUrl('/catalogo'),
      jsonLd: [
        breadcrumbNode([
          { name: 'Inicio', path: '/' },
          { name: 'Catálogo', path: '/catalogo' },
        ]),
        itemListNode(PARTS, 'Catálogo de repuestos Gollo Cardan'),
      ],
    };
  }

  if (segments[0] === 'catalogo' && segments[1]) {
    const category = getCategory(segments[1]);
    if (category) {
      const parts = getCategoryParts(category.id);
      return {
        title: `${category.name} para maquinaria agrícola | Gollo Cardan`,
        description: category.intro.slice(0, 158),
        canonical: absoluteUrl(`/catalogo/${category.id}`),
        ogImage: absoluteUrl(category.image),
        jsonLd: [
          breadcrumbNode([
            { name: 'Inicio', path: '/' },
            { name: 'Catálogo', path: '/catalogo' },
            { name: category.name, path: `/catalogo/${category.id}` },
          ]),
          itemListNode(parts, category.name),
        ],
      };
    }
  }

  if (segments[0] === 'repuestos' && segments[1]) {
    const part = getPart(decodeURIComponent(segments[1]));
    if (part) {
      const category = getCategory(part.categoryId);
      return {
        title: `${part.name} | Gollo Cardan`,
        description: part.summary.slice(0, 158),
        canonical: absoluteUrl(`/repuestos/${part.sku}`),
        ogImage: absoluteUrl(category?.image ?? DEFAULT_OG_IMAGE),
        jsonLd: [
          breadcrumbNode([
            { name: 'Inicio', path: '/' },
            { name: 'Catálogo', path: '/catalogo' },
            ...(category ? [{ name: category.name, path: `/catalogo/${category.id}` }] : []),
            { name: part.name, path: `/repuestos/${part.sku}` },
          ]),
          productNode(part),
        ],
      };
    }
  }

  if (path === '/cotizacion') {
    return {
      title: 'Cotizar repuesto o reparación | Gollo Cardan',
      description:
        'Pide tu cotización con los datos de tu vehículo o maquinaria. Completa el formulario y envíala por WhatsApp; te respondemos en horario de taller.',
      canonical: absoluteUrl('/cotizacion'),
      jsonLd: [
        breadcrumbNode([
          { name: 'Inicio', path: '/' },
          { name: 'Cotización', path: '/cotizacion' },
        ]),
      ],
    };
  }

  if (path === '/diagnostico') {
    return {
      title: 'Diagnóstico de cardán y transmisión | Gollo Cardan',
      description:
        'Vibración al acelerar, golpeteo en curvas o juego en la cruceta: cuéntanos el síntoma y te indicamos cómo revisarlo en nuestro taller agrícola.',
      canonical: absoluteUrl('/diagnostico'),
      jsonLd: [
        breadcrumbNode([
          { name: 'Inicio', path: '/' },
          { name: 'Diagnóstico', path: '/diagnostico' },
        ]),
        {
          '@type': 'Service',
          name: 'Diagnóstico y reparación de cardanes',
          serviceType: 'Reparación de cardanes y transmisiones agrícolas',
          provider: { '@id': STORE_ID },
          areaServed: { '@type': 'Country', name: 'Venezuela' },
        },
      ],
    };
  }

  if (segments[0] === 'panel') {
    return {
      title: 'Panel de Taller | Gollo Cardan',
      description: 'Acceso privado del equipo de Gollo Cardan.',
      canonical: absoluteUrl('/panel'),
      robots: 'noindex, nofollow',
      jsonLd: [],
    };
  }

  return {
    title: 'Página no encontrada | Gollo Cardan',
    description: 'La página que buscas no existe o cambió de dirección.',
    canonical: absoluteUrl(path),
    robots: 'noindex, nofollow',
    jsonLd: [],
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializeJsonLd(nodes: Record<string, unknown>[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
}

export interface HeadTagOptions {
  /** Rutas a precargar (p. ej. la imagen LCP de la portada). */
  preload?: { href: string; as: string; type?: string }[];
}

export function buildHeadTags(seo: RouteSeo, options: HeadTagOptions = {}): string {
  const image = seo.ogImage ?? DEFAULT_OG_IMAGE;
  const tags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    seo.robots ? `<meta name="robots" content="${escapeHtml(seo.robots)}" />` : '',
    `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteConfig.name)}" />`,
    `<meta property="og:locale" content="es_VE" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    ...(options.preload ?? []).map(
      (item) =>
        `<link rel="preload" as="${item.as}" href="${escapeHtml(item.href)}"${
          item.type ? ` type="${item.type}"` : ''
        } fetchpriority="high" />`
    ),
    seo.jsonLd.length > 0
      ? `<script type="application/ld+json" id="seo-jsonld">${serializeJsonLd(seo.jsonLd)}</script>`
      : '',
  ];
  return tags.filter(Boolean).join('\n    ');
}

export function getJsonLdText(nodes: Record<string, unknown>[]): string {
  return serializeJsonLd(nodes);
}

export interface SitemapEntry {
  path: string;
  changefreq: 'weekly' | 'monthly' | 'daily';
  priority: number;
  image?: string;
}

export function getSitemapEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { path: '/', changefreq: 'weekly', priority: 1 },
    { path: '/catalogo', changefreq: 'weekly', priority: 0.9 },
    ...CATEGORIES.map((category) => ({
      path: `/catalogo/${category.id}`,
      changefreq: 'weekly' as const,
      priority: 0.8,
    })),
    ...PARTS.map((part) => ({
      path: `/repuestos/${part.sku}`,
      changefreq: 'monthly' as const,
      priority: 0.7,
    })),
    { path: '/cotizacion', changefreq: 'monthly', priority: 0.6 },
    { path: '/diagnostico', changefreq: 'monthly', priority: 0.6 },
  ];
  return entries;
}

export function getPrerenderPaths(): string[] {
  return ['/', ...getSitemapEntries().map((entry) => entry.path).filter((path) => path !== '/')];
}
