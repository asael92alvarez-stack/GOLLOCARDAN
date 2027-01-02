export type Availability = 'stock' | 'pedido' | 'remanufacturado';

export interface AvailabilityMeta {
  label: string;
  description: string;
  schemaAvailability: string;
  schemaCondition?: string;
}

export const AVAILABILITY: Record<Availability, AvailabilityMeta> = {
  stock: {
    label: 'En stock',
    description: 'Disponible para entrega inmediata en mostrador.',
    schemaAvailability: 'https://schema.org/InStock',
  },
  pedido: {
    label: 'Bajo pedido',
    description: 'Se solicita al proveedor; al cotizar te confirmamos el tiempo de entrega.',
    schemaAvailability: 'https://schema.org/PreOrder',
  },
  remanufacturado: {
    label: 'Remanufacturado',
    description:
      'Pieza recuperada en nuestro taller: cruzetas y copas nuevas, eje rectificado y balanceado.',
    schemaAvailability: 'https://schema.org/InStock',
    schemaCondition: 'https://schema.org/RefurbishedCondition',
  },
};

export type CategoryIcon = 'cross' | 'shaft' | 'pto' | 'bearing' | 'consumables';

export interface CatalogCategory {
  id: string;
  name: string;
  short: string;
  intro: string;
  icon: CategoryIcon;
  image: string;
  imageAlt: string;
}

export interface CatalogPart {
  sku: string;
  name: string;
  categoryId: string;
  availability: Availability;
  priceUsd: number | null;
  unit: string;
  summary: string;
  description: string;
  brands: string[];
  applications: string[];
  oem: string[];
  specs: { label: string; value: string }[];
  featured?: boolean;
}

export const CATEGORIES: CatalogCategory[] = [
  {
    id: 'crucetas-y-yugos',
    name: 'Crucetas y yugos',
    short: 'Crucetas de rodillos, yugos estriados y de brida para ejes cardán.',
    intro:
      'Crucetas y yugos para cardanes de tractores, rastras, arados y transmisiones agrícolas. Piezas en acero templado, con copas engrasables y medidas verificadas en taller antes de despachar.',
    icon: 'cross',
    image: '/images/part-cruceta.webp',
    imageAlt: 'Cruceta de cardán de acero con cuatro copas de rodillos',
  },
  {
    id: 'cardanes-completos',
    name: 'Cardanes completos',
    short: 'Ejes armados, balanceados y listos para montar en tu equipo.',
    intro:
      'Cardanes completos armados y balanceados en nuestro taller: cruzetas, yugos, tubo telescópico y graserías. Se entregan probados y con la medida lista para instalar.',
    icon: 'shaft',
    image: '/images/part-cardan.webp',
    imageAlt: 'Cardán agrícola completo con dos cruzetas y tubo telescópico',
  },
  {
    id: 'transmisiones-y-tdf',
    name: 'Transmisiones y TDF',
    short: 'Tomas de fuerza, ejes estriados y tubos telescópicos.',
    intro:
      'Ejes de toma de fuerza (TDF), tubos telescópicos y transmisiones estriadas para implementos agrícolas. Repuestos nuevos y piezas recuperadas con rectificado y balanceo.',
    icon: 'pto',
    image: '/images/part-transmision.webp',
    imageAlt: 'Extremo de transmisión de toma de fuerza con yugo estriado',
  },
  {
    id: 'rodamientos-y-soportes',
    name: 'Rodamientos y soportes',
    short: 'Rodamientos, chumaceras y soportes centrales de cardán.',
    intro:
      'Rodamientos rígidos y cónicos, chumaceras de brida y soportes centrales para cardanes largos. Marcas reconocidas y medidas comunes de maquinaria agrícola.',
    icon: 'bearing',
    image: '/images/part-rodamiento.webp',
    imageAlt: 'Rodamiento cónico y soporte central de cardán sobre mesa de acero',
  },
  {
    id: 'insumos-de-taller',
    name: 'Insumos de taller',
    short: 'Electrodos y discos de corte para soldadura y reparación.',
    intro:
      'Consumibles de soldadura y corte para el taller y la finca: electrodos para acero al carbono y discos de corte para moladora de 14 pulgadas.',
    icon: 'consumables',
    image: '/images/part-insumos.webp',
    imageAlt: 'Electrodos de soldadura, discos de corte y guantes de cuero sobre mesa de trabajo',
  },
];

export const PARTS: CatalogPart[] = [
  {
    sku: 'CRZ-6200',
    name: 'Cruceta de cardán Serie 4 — 62 × 158 mm',
    categoryId: 'crucetas-y-yugos',
    availability: 'stock',
    priceUsd: 38,
    unit: 'unidad',
    summary:
      'Cruceta de rodillos con copas engrasables para cardanes de tractores e implementos de 40 a 75 HP.',
    description:
      'Cruceta de acero templado para service de cardán Serie 4. Se entrega con las cuatro copas de rodillos, seguros y grasería central. Medida verificada en taller antes del despacho.',
    brands: ['Massey Ferguson', 'John Deere', 'New Holland', 'Genérico'],
    applications: ['Tractores de 40 a 75 HP', 'Rastras y arados de tiro', 'Cardanes de implementos'],
    oem: ['6200-CR', 'Dana 5-62X'],
    specs: [
      { label: 'Medida', value: '62 × 158 mm' },
      { label: 'Serie', value: 'Serie 4' },
      { label: 'Copas', value: '4 × Ø 27 mm' },
      { label: 'Engrase', value: 'Grasería central' },
    ],
    featured: true,
  },
  {
    sku: 'CRZ-7200',
    name: 'Cruceta reforzada Serie 6 — 72 × 178 mm',
    categoryId: 'crucetas-y-yugos',
    availability: 'stock',
    priceUsd: 54,
    unit: 'unidad',
    summary:
      'Cruceta reforzada para cardanes Serie 6 de tractores de 75 a 120 HP y tomas de fuerza de 1.000 RPM.',
    description:
      'Cruceta de alta carga para transmisiones de trabajo continuo. Copas de rodillos con retén doble y grasería central que facilita el mantenimiento en finca.',
    brands: ['Massey Ferguson', 'John Deere', 'Case IH'],
    applications: ['Tractores de 75 a 120 HP', 'Tomas de fuerza de 1.000 RPM', 'Picadoras y ensiladoras'],
    oem: ['7200-CR', 'GWB 6-72X'],
    specs: [
      { label: 'Medida', value: '72 × 178 mm' },
      { label: 'Serie', value: 'Serie 6' },
      { label: 'Copas', value: '4 × Ø 30 mm' },
      { label: 'Engrase', value: 'Grasería central' },
    ],
    featured: true,
  },
  {
    sku: 'CRZ-8400',
    name: 'Cruceta agrícola Serie 8 — 84 × 220 mm',
    categoryId: 'crucetas-y-yugos',
    availability: 'pedido',
    priceUsd: 96,
    unit: 'unidad',
    summary:
      'Cruceta para cardanes Serie 8 de tractores de alta potencia e implementos pesados de arrastre.',
    description:
      'Cruceta de gran formato para equipos que trabajan bajo torque alto. Se solicita al proveedor según la medida exacta del eje; confirma tu número de parte al cotizar.',
    brands: ['John Deere', 'Case IH', 'New Holland'],
    applications: ['Tractores de más de 120 HP', 'Implementos pesados de arrastre'],
    oem: ['8400-CR', 'Dana 8-84X'],
    specs: [
      { label: 'Medida', value: '84 × 220 mm' },
      { label: 'Serie', value: 'Serie 8' },
      { label: 'Copas', value: '4 × Ø 35 mm' },
      { label: 'Entrega', value: 'Coordinada al cotizar' },
    ],
  },
  {
    sku: 'YGO-1000',
    name: 'Yugo exterior con estriado 1-3/8" — 21 dientes',
    categoryId: 'crucetas-y-yugos',
    availability: 'stock',
    priceUsd: 42,
    unit: 'unidad',
    summary:
      'Yugo exterior estriado para toma de fuerza de 1-3/8" y 21 dientes, con seguro de bola.',
    description:
      'Yugo exterior maquinado en acero 1045 para ejes de toma de fuerza de implementos. Estriado de 1-3/8" y 21 dientes con seguro de bola accesible para enganche rápido.',
    brands: ['Universal', 'Massey Ferguson', 'New Holland'],
    applications: ['Tomas de fuerza 1-3/8" · 21 dientes', 'Implementos de arrastre'],
    oem: ['TDF-1000-21', 'Weasler 102-2121'],
    specs: [
      { label: 'Estriado', value: '1-3/8" · 21 dientes' },
      { label: 'Perfil', value: 'Exterior con seguro de bola' },
      { label: 'Material', value: 'Acero 1045' },
    ],
  },
  {
    sku: 'YGO-2000',
    name: 'Yugo interior de brida con pernos',
    categoryId: 'crucetas-y-yugos',
    availability: 'pedido',
    priceUsd: 48,
    unit: 'unidad',
    summary:
      'Yugo interior de brida a 4 pernos para cardanes de implementos y transmisiones agrícolas.',
    description:
      'Yugo interior con brida circular de 4 pernos que permite desmontar el cardán sin desarmar la cruzeta. Consulta por la medida de brida de tu equipo.',
    brands: ['Genérico', 'Massey Ferguson'],
    applications: ['Bridas de cardán en implementos', 'Transmisiones fijas'],
    oem: ['YGO-B4', 'SKF 4C-BR'],
    specs: [
      { label: 'Brida', value: 'Circular de 4 pernos' },
      { label: 'Perfil', value: 'Interior' },
      { label: 'Material', value: 'Acero al carbono' },
    ],
  },
  {
    sku: 'CRD-1000',
    name: 'Cardán completo agrícola Serie 6 — 1.200 mm',
    categoryId: 'cardanes-completos',
    availability: 'stock',
    priceUsd: 285,
    unit: 'unidad',
    summary:
      'Cardán armado y balanceado dinámicamente, con dos cruzetas Serie 6, tubo telescópico y graserías.',
    description:
      'Cardán completo para tractores de 75 a 120 HP. Se arma con cruzetas Serie 6 nuevas, tubo telescópico con forro de grasa, yugos estriados y se balancea dinámicamente antes de entregar.',
    brands: ['Massey Ferguson', 'John Deere', 'New Holland'],
    applications: ['Tractores de 75 a 120 HP', 'Rastras, arados y sembradoras'],
    oem: ['GC-CRD-1200-6'],
    specs: [
      { label: 'Largo cerrado', value: '1.200 mm' },
      { label: 'Serie', value: 'Serie 6' },
      { label: 'Tubo', value: '76 × 3,5 mm' },
      { label: 'Balanceo', value: 'Dinámico en taller' },
    ],
    featured: true,
  },
  {
    sku: 'CRD-2000',
    name: 'Cardán telescópico Serie 4 — 900 mm',
    categoryId: 'cardanes-completos',
    availability: 'pedido',
    priceUsd: 240,
    unit: 'unidad',
    summary:
      'Cardán telescópico Serie 4 para tractores de 40 a 75 HP, segadoras y desmalezadoras.',
    description:
      'Eje cardán telescópico armado a medida para implementos livianos y medianos. Se despacha con cruzetas Serie 4 nuevas y balanceo de taller.',
    brands: ['Massey Ferguson', 'Ford', 'Genérico'],
    applications: ['Tractores de 40 a 75 HP', 'Segadoras y desmalezadoras'],
    oem: ['GC-CRD-900-4'],
    specs: [
      { label: 'Largo cerrado', value: '900 mm' },
      { label: 'Serie', value: 'Serie 4' },
      { label: 'Tubo', value: '57 × 3 mm' },
      { label: 'Balanceo', value: 'Dinámico en taller' },
    ],
  },
  {
    sku: 'CRD-3000',
    name: 'Cardán de eje delantero 4×4 — Serie 4',
    categoryId: 'cardanes-completos',
    availability: 'remanufacturado',
    priceUsd: 195,
    unit: 'unidad',
    summary:
      'Pieza recuperada en taller: cruzetas y copas nuevas, eje rectificado, balanceado y pintado.',
    description:
      'Cardán original de eje delantero 4×4 recuperado en nuestro taller. Cambiamos cruzetas, copas y seguros, rectificamos el eje, balanceamos y pintamos. Se entrega lista para montar.',
    brands: ['Ford', 'Massey Ferguson', 'New Holland'],
    applications: ['Tractores 4×4 con eje delantero motorizado'],
    oem: ['GC-REM-CRD-4'],
    specs: [
      { label: 'Condición', value: 'Remanufacturado en taller' },
      { label: 'Serie', value: 'Serie 4' },
      { label: 'Incluye', value: 'Cruzetas y copas nuevas' },
      { label: 'Balanceo', value: 'Dinámico en taller' },
    ],
  },
  {
    sku: 'CRD-4000',
    name: 'Cardán con embrague de seguridad — Tractor 90 HP',
    categoryId: 'cardanes-completos',
    availability: 'pedido',
    priceUsd: 460,
    unit: 'unidad',
    summary:
      'Cardán con embrague de fricción ajustable para proteger la transmisión ante arranques bruscos.',
    description:
      'Cardán con embrague de seguridad para implementos con arranque brusco (picadoras, ensiladoras). Se arma con la medida de tu equipo y se calibra el par de patinaje en taller.',
    brands: ['John Deere', 'New Holland', 'Case IH'],
    applications: ['Tractores de 80 a 100 HP', 'Picadoras y ensiladoras'],
    oem: ['GC-CRD-EMB-6'],
    specs: [
      { label: 'Serie', value: 'Serie 6' },
      { label: 'Embrague', value: 'Fricción ajustable' },
      { label: 'Largo', value: 'A medida del equipo' },
      { label: 'Balanceo', value: 'Dinámico en taller' },
    ],
  },
  {
    sku: 'TDF-1000',
    name: 'Eje de toma de fuerza 1-3/8" — 21 dientes',
    categoryId: 'transmisiones-y-tdf',
    availability: 'stock',
    priceUsd: 120,
    unit: 'unidad',
    summary:
      'Eje estriado de TDF en acero 1045, rectificado y balanceado, para transmisión a implementos.',
    description:
      'Eje de toma de fuerza de 1-3/8" y 21 dientes, maquinado en acero 1045 y balanceado en taller. Ideal para reponer ejes gastados o armar una transmisión nueva.',
    brands: ['Massey Ferguson', 'John Deere', 'Universal'],
    applications: ['Tomas de fuerza de tractor', 'Transmisión a implementos'],
    oem: ['TDF-1350-21'],
    specs: [
      { label: 'Estriado', value: '1-3/8" · 21 dientes' },
      { label: 'Largo', value: '600 mm' },
      { label: 'Material', value: 'Acero 1045 estirado' },
      { label: 'Acabado', value: 'Rectificado y balanceado' },
    ],
    featured: true,
  },
  {
    sku: 'TDF-2000',
    name: 'Tubo telescópico TDF con estriado interior',
    categoryId: 'transmisiones-y-tdf',
    availability: 'stock',
    priceUsd: 150,
    unit: 'unidad',
    summary:
      'Tubo telescópico con estriado interior y forro de grasa para transmisiones de toma de fuerza.',
    description:
      'Tubo telescópico que permite variar la longitud del cardán al levantar o girar el implemento. Estriado interior maquinado en taller y forro de grasa para trabajo en polvo.',
    brands: ['Universal', 'Massey Ferguson'],
    applications: ['Transmisiones telescópicas de TDF', 'Implementos de arrastre'],
    oem: ['TDF-TUB-750'],
    specs: [
      { label: 'Perfil', value: 'Estriado interior' },
      { label: 'Largo', value: '750 mm' },
      { label: 'Acabado', value: 'Forro de grasa' },
    ],
  },
  {
    sku: 'TDF-3000',
    name: 'Transmisión TDF completa con cruzeta y yugos',
    categoryId: 'transmisiones-y-tdf',
    availability: 'pedido',
    priceUsd: 410,
    unit: 'unidad',
    summary:
      'Transmisión completa Serie 6 para tractores de 90 a 150 HP, armada y balanceada a medida.',
    description:
      'Transmisión completa de toma de fuerza con dos cruzetas, yugos, tubo telescópico y graserías. Se arma según la medida del equipo y se balancea antes de despachar.',
    brands: ['John Deere', 'New Holland', 'Case IH'],
    applications: ['Tractores de 90 a 150 HP', 'Picadoras y ensiladoras'],
    oem: ['GC-TDF-1100-6'],
    specs: [
      { label: 'Serie', value: 'Serie 6' },
      { label: 'Largo', value: '1.100 mm' },
      { label: 'Incluye', value: '2 cruzetas y graserías' },
      { label: 'Balanceo', value: 'Dinámico en taller' },
    ],
  },
  {
    sku: 'ROD-6204',
    name: 'Rodamiento rígido de bolas 6204-2RS',
    categoryId: 'rodamientos-y-soportes',
    availability: 'stock',
    priceUsd: 9,
    unit: 'unidad',
    summary: 'Rodamiento sellado 6204-2RS para soportes de cardán, ejes y equipos de taller.',
    description:
      'Rodamiento rígido de bolas con doble sello de caucho, listo para trabajar en ambientes con polvo y humedad. Medida común en soportes centrales y equipos de taller.',
    brands: ['SKF', 'FAG', 'Genérico'],
    applications: ['Soportes centrales de cardán', 'Ejes y equipos de taller'],
    oem: ['6204-2RS', 'SKF 6204-2RSH'],
    specs: [
      { label: 'Ø interior', value: '20 mm' },
      { label: 'Ø exterior', value: '47 mm' },
      { label: 'Ancho', value: '14 mm' },
      { label: 'Sellado', value: 'Doble sello (2RS)' },
    ],
  },
  {
    sku: 'ROD-32008',
    name: 'Rodamiento cónico 32008-X',
    categoryId: 'rodamientos-y-soportes',
    availability: 'stock',
    priceUsd: 18,
    unit: 'unidad',
    summary: 'Rodamiento cónico para ruedas y ejes de implementos agrícolas.',
    description:
      'Rodamiento de rodillos cónicos para cargas combinadas en ruedas y ejes de implementos. Se entrega en su empaque original de fábrica.',
    brands: ['SKF', 'FAG', 'Genérico'],
    applications: ['Ruedas y ejes de implementos', 'Soportes de transmisión'],
    oem: ['32008-X', 'SKF 32008 X/Q'],
    specs: [
      { label: 'Ø interior', value: '40 mm' },
      { label: 'Ø exterior', value: '68 mm' },
      { label: 'Ancho', value: '19 mm' },
    ],
  },
  {
    sku: 'SOP-1000',
    name: 'Soporte central de cardán con base',
    categoryId: 'rodamientos-y-soportes',
    availability: 'pedido',
    priceUsd: 58,
    unit: 'unidad',
    summary:
      'Soporte central con base metálica y grasería para cardanes largos con eje intermedio.',
    description:
      'Soporte central que sostiene el eje intermedio de cardanes largos y evita vibraciones. Base perforada para montar en chasis; se suministra con rodamiento y grasería.',
    brands: ['Genérico', 'Massey Ferguson'],
    applications: ['Cardanes largos con eje intermedio', 'Transmisiones de implementos'],
    oem: ['SOP-C100'],
    specs: [
      { label: 'Tubo compatible', value: 'Ø 50 a 76 mm' },
      { label: 'Base', value: 'Metálica con perforaciones' },
      { label: 'Engrase', value: 'Grasería' },
    ],
  },
  {
    sku: 'CHU-2000',
    name: 'Chumacera de brida de 2 pernos',
    categoryId: 'rodamientos-y-soportes',
    availability: 'stock',
    priceUsd: 26,
    unit: 'unidad',
    summary: 'Chumacera de brida con rodamiento sellado para ejes de transmisión de 25 mm.',
    description:
      'Unidad de rodamiento de brida con cuerpo de hierro fundido y rodamiento sellado. Práctica para montar ejes de transmisión en implementos y equipos de taller.',
    brands: ['SKF', 'FAG'],
    applications: ['Ejes de transmisión', 'Implementos y equipos de taller'],
    oem: ['SY-25-2RS'],
    specs: [
      { label: 'Ø del eje', value: '25 mm' },
      { label: 'Cierre', value: 'Estanco (2RS)' },
      { label: 'Cuerpo', value: 'Hierro fundido' },
    ],
  },
  {
    sku: 'ELE-6011',
    name: 'Electrodo E6011 1/8" — caja × 5 kg',
    categoryId: 'insumos-de-taller',
    availability: 'stock',
    priceUsd: 22,
    unit: 'caja',
    summary: 'Electrodo rutílico E6011 de 1/8" para soldadura de aceros al carbono.',
    description:
      'Electrodo AWS E6011 de penetración profunda para soldar aceros al carbono en posición vertical y sobrecabezal. Requerido para reparaciones de piezas agrícolas.',
    brands: ['Genérico'],
    applications: ['Soldadura de aceros al carbono', 'Reparación de piezas agrícolas'],
    oem: ['AWS E6011'],
    specs: [
      { label: 'Clasificación', value: 'AWS E6011' },
      { label: 'Diámetro', value: '3,2 mm (1/8")' },
      { label: 'Contenido', value: 'Caja × 5 kg' },
    ],
  },
  {
    sku: 'DIS-0415',
    name: 'Disco de corte metal 14" — pack × 10',
    categoryId: 'insumos-de-taller',
    availability: 'stock',
    priceUsd: 34,
    unit: 'pack',
    summary: 'Discos de corte de 14" para acero y perfiles, pack de 10 unidades.',
    description:
      'Discos abrasivos de corte para moladora angular de 14". Cortan acero, perfiles y tubos con desgaste parejo; rendimiento pensado para uso diario de taller.',
    brands: ['Genérico'],
    applications: ['Corte de acero y perfiles', 'Moladora angular de 14"'],
    oem: ['DIS-355'],
    specs: [
      { label: 'Diámetro', value: '355 mm (14")' },
      { label: 'Contenido', value: 'Pack × 10 unidades' },
    ],
  },
];

const categoryById = new Map(CATEGORIES.map((category) => [category.id, category]));

const normalizedHaystack = new Map(
  PARTS.map((part) => {
    const category = categoryById.get(part.categoryId);
    const haystack = [
      part.sku,
      part.name,
      part.summary,
      part.description,
      category?.name ?? '',
      ...part.brands,
      ...part.applications,
      ...part.oem,
      ...part.specs.flatMap((spec) => [spec.label, spec.value]),
    ]
      .join(' ')
      .toLowerCase();
    return [part.sku, normalizeForSearch(haystack)] as const;
  })
);

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Unifica "cruzeta" y "cruceta" para que ambas grafías encuentren la misma pieza. */
function normalizeForSearch(value: string): string {
  return stripAccents(value.toLowerCase()).replace(/cruzeta/g, 'cruceta');
}

function tokenize(query: string): string[] {
  return normalizeForSearch(query)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function getCategory(categoryId: string): CatalogCategory | undefined {
  return categoryById.get(categoryId);
}

export function getPart(sku: string): CatalogPart | undefined {
  const target = sku.trim().toLowerCase();
  return PARTS.find((part) => part.sku.toLowerCase() === target);
}

export function getCategoryParts(categoryId: string): CatalogPart[] {
  return PARTS.filter((part) => part.categoryId === categoryId);
}

export function getFeaturedParts(): CatalogPart[] {
  return PARTS.filter((part) => part.featured);
}

export function getRelatedParts(part: CatalogPart, limit = 3): CatalogPart[] {
  return PARTS.filter((candidate) => candidate.categoryId === part.categoryId && candidate.sku !== part.sku).slice(
    0,
    limit
  );
}

export function getCategoryCount(categoryId: string): number {
  return PARTS.filter((part) => part.categoryId === categoryId).length;
}

export interface PartFilters {
  q?: string;
  categoryId?: string;
  brand?: string;
  availability?: Availability | '';
}

export function filterParts(filters: PartFilters, source: CatalogPart[] = PARTS): CatalogPart[] {
  const tokens = filters.q ? tokenize(filters.q) : [];
  return source.filter((part) => {
    if (filters.categoryId && part.categoryId !== filters.categoryId) return false;
    if (filters.brand && !part.brands.some((brand) => brand === filters.brand)) return false;
    if (filters.availability && part.availability !== filters.availability) return false;
    if (tokens.length > 0) {
      const haystack = normalizedHaystack.get(part.sku) ?? '';
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }
    return true;
  });
}

export function searchParts(query: string, limit = 5): CatalogPart[] {
  return filterParts({ q: query }).slice(0, limit);
}

export function getAllBrands(): string[] {
  return Array.from(new Set(PARTS.flatMap((part) => part.brands))).sort((a, b) => a.localeCompare(b, 'es'));
}

/** Marcas de maquinaria que se ofrecen en el formulario de cotización. */
export const MACHINE_BRANDS = [
  'Massey Ferguson',
  'John Deere',
  'New Holland',
  'Case IH',
  'Ford',
  'Belarus',
  'Universal / Fiat',
  'Otra marca',
];

export function formatPriceUsd(price: number | null): string {
  if (price === null) return 'A cotizar';
  const [whole, decimals] = price.toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${grouped},${decimals}`;
}
