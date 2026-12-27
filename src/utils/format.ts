import type { Client, DeliveryNote, InternalConsumption, LineItem, OrderDeposit, Quote, WorkshopConfig } from '../types';

export function formatUsd(val: number): string {
  const num = Number(val || 0);
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBs(valUsd: number, exchangeRate: number): string {
  const total = Number(valUsd || 0) * Number(exchangeRate || 0);
  return `${total.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Bs`;
}

export function formatBsDirect(valBs: number): string {
  return `${Number(valBs || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Bs`;
}

export function calcItemsTotal(items: LineItem[] = []): number {
  return items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPriceUsd || 0), 0);
}

export function calcDepositsTotal(deposits: OrderDeposit[] = []): number {
  return deposits.reduce((sum, d) => sum + Number(d.amountUsd || 0), 0);
}

export function calcConsumptionCost(consumption: InternalConsumption[] = []): number {
  return consumption.reduce((sum, c) => sum + Number(c.qty || 0) * Number(c.costUsd || 0), 0);
}

export function getCurrentTimeStr(): string {
  return new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
}

export function getCurrentDateStr(): string {
  return new Date().toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Returns today's date in YYYY-MM-DD using the local timezone (avoids UTC day drift).
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converts a YYYY-MM-DD input value into DD/MM/YYYY display format.
 * Falls back to the current date if empty or invalid.
 */
export function isoDateToDisplayDate(isoDate?: string): string {
  if (!isoDate) return getCurrentDateStr();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return getCurrentDateStr();
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Computes the next strictly increasing sequential ID using existing records
 * so deletions never cause duplicate Quote, Order, or Delivery Note numbers.
 */
export function nextSequentialId(
  prefix: string,
  existingIds: string[],
  padLength: number,
  floor: number
): string {
  const regex = new RegExp(`^${prefix}-(\\d+)$`);
  let maxNum = floor;
  for (const id of existingIds) {
    const match = id.match(regex);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(padLength, '0')}`;
}

export function normalizeVePhone(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('58')) return digits;
  return digits.startsWith('0') ? `58${digits.slice(1)}` : digits;
}

export function buildQuoteWhatsAppText(
  quote: Quote,
  config: WorkshopConfig,
  exchangeRate: number
): string {
  const totalUsd = calcItemsTotal(quote.items);
  const lines = quote.items
    .map((i) => `• ${i.qty}x ${i.description}: ${formatUsd(i.qty * i.unitPriceUsd)}`)
    .join('\n');
  return [
    `*${config.name}*`,
    `Cotización: *${quote.id}*`,
    `Fecha: ${quote.date}`,
    `Cliente: ${quote.clientName}`,
    quote.machinery ? `Maquinaria: ${quote.machinery}` : '',
    '',
    'Detalle:',
    lines,
    '',
    `*TOTAL: ${formatUsd(totalUsd)}* (${formatBs(totalUsd, exchangeRate)})`,
    `Tasa BCV: ${exchangeRate.toFixed(2)} Bs/$`,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
}

export function buildDeliveryNoteWhatsAppText(
  note: DeliveryNote,
  config: WorkshopConfig
): string {
  const lines = note.items
    .map((i) => `• ${i.qty}x ${i.description}: ${formatUsd(i.qty * i.unitPriceUsd)}`)
    .join('\n');
  return [
    `*${config.name}*`,
    `Nota de Entrega: *${note.id}*`,
    `Fecha: ${note.date}`,
    `Cliente: ${note.clientName}`,
    note.machinery ? `Maquinaria: ${note.machinery}` : '',
    note.technician ? `Técnico: ${note.technician}` : '',
    '',
    'Trabajos / Repuestos:',
    lines,
    '',
    `*TOTAL: ${formatUsd(note.totalUsd)}* (${formatBsDirect(note.totalBs)})`,
    `Abonado previo: ${formatUsd(note.paidPreviouslyUsd)}`,
    `Pagado al retirar: ${formatUsd(note.paidAtDispatchUsd)} (${note.paymentMethod})`,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
}

export function buildDebtReminderWhatsAppText(
  client: Client,
  config: WorkshopConfig,
  exchangeRate: number
): string {
  return [
    `Hola, *${client.name}*.`,
    `Le saludamos de *${config.name}*.`,
    '',
    `Le recordamos amablemente que su cuenta mantiene un saldo pendiente de:`,
    `*${formatUsd(client.balanceUsd)}* (${formatBs(client.balanceUsd, exchangeRate)})`,
    `Tasa BCV ref.: ${exchangeRate.toFixed(2)} Bs/$`,
    '',
    `Quedamos atentos para coordinar su pago. Gracias.`,
  ].join('\n');
}

export function buildWhatsAppHref(phone: string, text: string): string {
  const waPhone = normalizeVePhone(phone);
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Compresses uploaded workshop photos to JPEG (max 900px wide) so multiple
 * before/after photos fit comfortably inside localStorage quota.
 */
export function compressImageFile(file: File, maxDimension = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error al leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
