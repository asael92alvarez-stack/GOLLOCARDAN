import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { INPUT_CLS, PAYMENT_METHODS, SELECT_CLS } from '../../data/initialData';
import type { Client, InventoryItem, LineItem, PaymentMethod } from '../../types';
import { calcItemsTotal, formatBs, formatUsd, getTodayIsoDate } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface PosDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  inventory: InventoryItem[];
  exchangeRate: number;
  onConfirmSale: (payload: {
    clientId: string;
    cart: LineItem[];
    paymentMethod: PaymentMethod;
    dateIso?: string;
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function PosDrawer({
  isOpen,
  onClose,
  clients,
  inventory,
  exchangeRate,
  onConfirmSale,
  onNotify,
}: PosDrawerProps) {
  const [clientId, setClientId] = useState('mostrador');
  const [selectedPartId, setSelectedPartId] = useState(inventory[0]?.id || '');
  const [cart, setCart] = useState<LineItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('USD Efectivo');
  const [saleDate, setSaleDate] = useState(getTodayIsoDate);

  useEffect(() => {
    if (isOpen) {
      setSaleDate(getTodayIsoDate());
    }
  }, [isOpen]);

  const handleAdd = (partId: string) => {
    const part = inventory.find((i) => i.id === partId);
    if (!part) return;
    if (part.stock <= 0) {
      onNotify(`Sin stock disponible de ${part.name}`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.inventoryId === part.id);
      if (existing) {
        if (existing.qty >= part.stock) {
          onNotify(`Stock máximo alcanzado (${part.stock} uds)`, 'error');
          return prev;
        }
        return prev.map((i) =>
          i.inventoryId === part.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: `pos-${Date.now()}`,
          type: 'part',
          inventoryId: part.id,
          sku: part.sku,
          description: part.name,
          qty: 1,
          unitPriceUsd: part.priceUsd,
          maxStock: part.stock,
        },
      ];
    });
  };

  const handleQty = (inventoryId: string | undefined, delta: number) => {
    if (!inventoryId) return;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.inventoryId !== inventoryId) return item;
          const max = item.maxStock ?? Infinity;
          const next = item.qty + delta;
          if (next > max) {
            onNotify(`Solo hay ${max} uds en almacén`, 'error');
            return item;
          }
          return { ...item, qty: next };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      onNotify('Agrega al menos un repuesto para vender', 'error');
      return;
    }
    if (paymentMethod === 'Crédito' && clientId === 'mostrador') {
      onNotify('Selecciona un cliente registrado para vender a Crédito', 'error');
      return;
    }
    onConfirmSale({ clientId, cart, paymentMethod, dateIso: saleDate });
    setCart([]);
    setClientId('mostrador');
    setPaymentMethod('USD Efectivo');
    setSaleDate(getTodayIsoDate());
  };

  const totalUsd = calcItemsTotal(cart);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Venta rápida de mostrador"
      subtitle="Descuenta stock, registra el ingreso en caja y emite Nota de Entrega"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Cliente</label>
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="mostrador">Cliente de mostrador (Contado)</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.rif})
              </option>
            ))}
          </select>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-zinc-200 space-y-2">
          <label className="block text-xs font-semibold text-zinc-700">
            Agregar repuesto o insumo
          </label>
          <div className="flex gap-2">
            <select
              value={selectedPartId || inventory[0]?.id || ''}
              onChange={(e) => setSelectedPartId(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-zinc-300 text-xs bg-white"
            >
              {inventory.length === 0 && (
                <option value="">Sin repuestos en almacén</option>
              )}
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.name} — {formatUsd(inv.priceUsd)} (Stock: {inv.stock})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={inventory.length === 0}
              onClick={() => handleAdd(selectedPartId || inventory[0]?.id || '')}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer shrink-0 whitespace-nowrap"
            >
              Sumar
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-100 text-xs font-semibold text-zinc-600">
            Artículos en ticket ({cart.length})
          </div>
          {cart.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              Selecciona repuestos arriba para armar la venta.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {cart.map((item) => (
                <div key={item.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-900 truncate">{item.description}</div>
                    <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {formatUsd(item.unitPriceUsd)} c/u
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="flex items-center border border-zinc-200 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleQty(item.inventoryId, -1)}
                        className="p-1.5 bg-zinc-50 hover:bg-zinc-100 cursor-pointer"
                        aria-label="Restar unidad"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 font-mono font-semibold tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => handleQty(item.inventoryId, 1)}
                        className="p-1.5 bg-zinc-50 hover:bg-zinc-100 cursor-pointer"
                        aria-label="Sumar unidad"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono font-bold text-zinc-900 w-16 text-right tabular-nums">
                      {formatUsd(item.qty * item.unitPriceUsd)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
            Método de pago
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`p-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  paymentMethod === m
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            {paymentMethod === 'Crédito'
              ? 'Fecha de la venta a crédito (admite fechas anteriores)'
              : 'Fecha de venta (admite fechas anteriores)'}
          </label>
          <input
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
            required
          />
        </div>

        <div className="p-4 rounded-xl bg-zinc-900 text-white flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-400">Total a cobrar</span>
          <div className="text-right font-mono tabular-nums">
            <div className="text-xl font-bold text-amber-400">{formatUsd(totalUsd)}</div>
            <div className="text-xs text-zinc-300">{formatBs(totalUsd, exchangeRate)}</div>
          </div>
        </div>

        <button
          type="submit"
          disabled={cart.length === 0}
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          Cobrar y emitir nota
        </button>
      </form>
    </Drawer>
  );
}
