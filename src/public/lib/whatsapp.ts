import { siteConfig } from '../site';

export function normalizeWhatsAppPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('58')) return digits;
  if (digits.startsWith('0')) return `58${digits.slice(1)}`;
  return `58${digits}`;
}

export function whatsappUrl(text: string): string {
  const phone = normalizeWhatsAppPhone(siteConfig.whatsapp);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export const defaultWhatsappUrl = whatsappUrl(siteConfig.whatsappDefaultMessage);

export function buildPartWhatsappText(partName: string, sku: string): string {
  return [
    'Hola Gollo Cardan, quiero consultar por este repuesto:',
    `• ${partName}`,
    `• SKU: ${sku}`,
  ].join('\n');
}

export interface QuoteMessageInput {
  folio: string;
  partLabel: string;
  quantity: number;
  brand: string;
  model: string;
  year: string;
  name: string;
  phone: string;
  notes: string;
}

export function buildQuoteMessage(input: QuoteMessageInput): string {
  const equipment = [input.brand, input.model, input.year].filter(Boolean).join(' ');
  return [
    `*Solicitud de cotización* — ${siteConfig.name}`,
    `Folio: ${input.folio}`,
    '',
    `*Repuesto:* ${input.partLabel}`,
    `*Cantidad:* ${input.quantity}`,
    `*Equipo:* ${equipment || 'No indicado'}`,
    '',
    `*Nombre:* ${input.name}`,
    `*Teléfono:* ${input.phone}`,
    input.notes.trim() ? `*Notas:* ${input.notes.trim()}` : '',
  ]
    .filter((line, index, lines) => line !== '' || (index > 0 && lines[index - 1] !== ''))
    .join('\n');
}

export interface DiagnosticMessageInput {
  folio: string;
  brand: string;
  model: string;
  year: string;
  symptom: string;
  description: string;
  hasMedia: boolean;
  name: string;
  phone: string;
}

export function buildDiagnosticMessage(input: DiagnosticMessageInput): string {
  const equipment = [input.brand, input.model, input.year].filter(Boolean).join(' ');
  return [
    `*Diagnóstico de cardán* — ${siteConfig.name}`,
    `Folio: ${input.folio}`,
    '',
    `*Equipo:* ${equipment || 'No indicado'}`,
    `*Síntoma:* ${input.symptom}`,
    input.description.trim() ? `*Detalle:* ${input.description.trim()}` : '',
    input.hasMedia ? '*Foto/video:* lo adjunto en este chat.' : '',
    '',
    `*Nombre:* ${input.name}`,
    `*Teléfono:* ${input.phone}`,
  ]
    .filter((line, index, lines) => line !== '' || (index > 0 && lines[index - 1] !== ''))
    .join('\n');
}
