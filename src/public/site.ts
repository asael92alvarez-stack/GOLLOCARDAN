export const SITE_URL = 'https://gollocardan.vercel.app';

/**
 * Datos públicos del taller. El teléfono se toma de la configuración por defecto
 * del panel; si cambia el número real del taller, actualízalo aquí (o define
 * VITE_WHATSAPP_PHONE en el proyecto de Vercel).
 */
const envPhone =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_WHATSAPP_PHONE as string | undefined)
    : undefined;

export const siteConfig = {
  name: 'Gollo Cardan',
  legalName: 'Gollo Cardan',
  tagline: 'Soldadura agrícola · Tornería · Cardanes y repuestos',
  description:
    'Taller especializado en cardanes, transmisiones, crucetas y repuestos para maquinaria agrícola. Diagnóstico en taller y cotización por WhatsApp.',
  phone: envPhone || '0414-555-0011',
  whatsapp: envPhone || '0414-555-0011',
  rif: 'J-40998877-1',
  addressStreet: 'Zona Industrial Agrícola, Galpón 4',
  addressCountry: 'VE',
  hoursText: 'Lun a Vie · 8:00 a 17:00 / Sáb · 8:00 a 13:00',
  openingHours: [
    {
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '08:00',
      closes: '17:00',
    },
    { days: ['Saturday'], opens: '08:00', closes: '13:00' },
  ],
  warrantyText: 'Garantía de taller de 90 días en mano de obra',
  whatsappDefaultMessage:
    'Hola Gollo Cardan, quiero información sobre cardanes y repuestos para maquinaria agrícola.',
} as const;
