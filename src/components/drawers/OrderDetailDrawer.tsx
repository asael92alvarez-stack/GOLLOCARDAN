import { useEffect, useState } from 'react';
import {
  Camera,
  DollarSign,
  Flame,
  HardHat,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { INPUT_CLS, NON_CREDIT_PAYMENT_METHODS, SELECT_CLS } from '../../data/initialData';
import type {
  InternalConsumption,
  InventoryItem,
  LineItem,
  NonCreditPaymentMethod,
  WorkshopConfig,
  WorkshopOrder,
} from '../../types';
import {
  calcConsumptionCost,
  calcDepositsTotal,
  calcItemsTotal,
  compressImageFile,
  formatUsd,
  getTodayIsoDate,
} from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface OrderDetailDrawerProps {
  order: WorkshopOrder | null;
  config: WorkshopConfig;
  inventory: InventoryItem[];
  onClose: () => void;
  onUpdateTechnician: (orderId: string, tech: string) => void;
  onAddExtra: (orderId: string, item: LineItem) => void;
  onRemoveItem: (orderId: string, itemId: string) => void;
  onAddDeposit: (
    orderId: string,
    amountUsd: number,
    method: NonCreditPaymentMethod,
    dateIso?: string
  ) => void;
  onSetPhoto: (orderId: string, type: 'before' | 'after', dataUrl: string | null) => void;
  onAddConsumption: (orderId: string, partId: string, qty: number) => void;
  onRemoveConsumption: (orderId: string, entry: InternalConsumption) => void;
  onDeleteOrder: (order: WorkshopOrder) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function OrderDetailDrawer({
  order,
  config,
  inventory,
  onClose,
  onUpdateTechnician,
  onAddExtra,
  onRemoveItem,
  onAddDeposit,
  onSetPhoto,
  onAddConsumption,
  onRemoveConsumption,
  onDeleteOrder,
  onNotify,
}: OrderDetailDrawerProps) {
  const [tab, setTab] = useState<'trabajos' | 'fotos' | 'consumo'>('trabajos');
  const [extraType, setExtraType] = useState<'service' | 'part'>('service');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraQty, setExtraQty] = useState('1');
  const [extraPrice, setExtraPrice] = useState('');
  const [extraPartId, setExtraPartId] = useState(inventory[0]?.id || '');
  const [depositUsd, setDepositUsd] = useState('');
  const [depositMethod, setDepositMethod] = useState<NonCreditPaymentMethod>('USD Efectivo');
  const [depositDate, setDepositDate] = useState(getTodayIsoDate);
  const [consumptionPartId, setConsumptionPartId] = useState(inventory[1]?.id || inventory[0]?.id || '');
  const [consumptionQty, setConsumptionQty] = useState('1');
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    setDepositDate(getTodayIsoDate());
  }, [order?.id]);

  if (!order) return null;

  const totalUsd = calcItemsTotal(order.items);
  const paidUsd = calcDepositsTotal(order.deposits);
  const remainingUsd = Math.max(0, totalUsd - paidUsd);
  const consumptionCostUsd = calcConsumptionCost(order.internalConsumption);

  const handleAddExtraSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, parseInt(extraQty, 10) || 1);
    if (extraType === 'service') {
      const price = parseFloat(extraPrice);
      if (!extraDesc.trim() || Number.isNaN(price) || price < 0) {
        onNotify('Ingresa descripción y precio válido', 'error');
        return;
      }
      onAddExtra(order.id, {
        id: `ext-srv-${Date.now()}`,
        type: 'service',
        description: extraDesc.trim(),
        qty,
        unitPriceUsd: price,
      });
      setExtraDesc('');
      setExtraPrice('');
      setExtraQty('1');
    } else {
      const part = inventory.find((i) => i.id === extraPartId) || inventory[0];
      if (!part) return;
      onAddExtra(order.id, {
        id: `ext-prt-${Date.now()}`,
        type: 'part',
        inventoryId: part.id,
        description: part.name,
        qty,
        unitPriceUsd: part.priceUsd,
      });
      setExtraQty('1');
    }
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositUsd);
    if (!amt || amt <= 0) return;
    if (remainingUsd <= 0) {
      onNotify('Esta orden ya está pagada en su totalidad', 'error');
      return;
    }
    if (amt > remainingUsd + 0.009) {
      onNotify(`El abono no puede superar el saldo restante (${formatUsd(remainingUsd)})`, 'error');
      return;
    }
    onAddDeposit(order.id, Math.min(amt, remainingUsd), depositMethod, depositDate);
    setDepositUsd('');
    setDepositDate(getTodayIsoDate());
  };

  const handlePhotoSelect = async (type: 'before' | 'after', file?: File) => {
    if (!file) return;
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      onSetPhoto(order.id, type, compressed);
    } catch {
      onNotify('No se pudo procesar la imagen', 'error');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleConsumptionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = consumptionPartId || inventory[0]?.id;
    const qty = Math.max(1, parseInt(consumptionQty, 10) || 1);
    if (!targetId) return;
    onAddConsumption(order.id, targetId, qty);
    setConsumptionQty('1');
  };

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title={`Orden ${order.id}`}
      subtitle={`${order.clientName} · ${order.machinery || 'Taller'}`}
    >
      <div className="space-y-4">
        {/* Technician assignment */}
        <div className="p-3 bg-white rounded-xl border border-zinc-200 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5 shrink-0">
            <HardHat className="w-4 h-4 text-amber-600" />
            Técnico
          </span>
          <select
            value={order.technician || 'Sin asignar'}
            onChange={(e) => onUpdateTechnician(order.id, e.target.value)}
            className="flex-1 px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs font-semibold text-zinc-900"
          >
            <option value="Sin asignar">Sin asignar</option>
            {config.technicians.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 bg-zinc-200/70 p-1 rounded-lg">
          {[
            { id: 'trabajos' as const, label: 'Trabajos', icon: DollarSign },
            { id: 'fotos' as const, label: 'Fotos', icon: Camera },
            { id: 'consumo' as const, label: 'Consumo', icon: Flame },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'trabajos' && (
          <div className="space-y-4">
            <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-2 text-xs">
              <div className="font-semibold text-zinc-500">Trabajos y repuestos</div>
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center gap-2 text-zinc-800">
                  <span>
                    <strong className="font-mono text-zinc-900 mr-1.5">{item.qty}x</strong>
                    {item.description}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold tabular-nums">
                      {formatUsd(item.qty * item.unitPriceUsd)}
                    </span>
                    {order.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveItem(order.id, item.id)}
                        className="text-zinc-400 hover:text-red-600 cursor-pointer"
                        title="Quitar ítem"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <div className="border-t border-zinc-100 pt-2.5 mt-2 space-y-1 font-mono tabular-nums">
                <div className="flex justify-between font-bold text-sm text-zinc-900">
                  <span>Total orden</span>
                  <span>{formatUsd(totalUsd)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Abonado</span>
                  <span>-{formatUsd(paidUsd)}</span>
                </div>
                <div className="flex justify-between text-amber-700 font-bold text-sm">
                  <span>Resta por pagar</span>
                  <span>{formatUsd(remainingUsd)}</span>
                </div>
              </div>
            </div>

            {order.deposits.length > 0 && (
              <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-2 text-xs">
                <div className="font-semibold text-zinc-500">Historial de abonos</div>
                {order.deposits.map((dep) => (
                  <div key={dep.id} className="flex justify-between items-center font-mono tabular-nums">
                    <span className="text-zinc-600">
                      {dep.date} · {dep.method}
                    </span>
                    <span className="font-semibold text-emerald-700">+{formatUsd(dep.amountUsd)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Add extra item */}
            <form
              onSubmit={handleAddExtraSubmit}
              className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-800">Agregar extra</span>
                <div className="inline-flex rounded-md bg-zinc-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setExtraType('service')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      extraType === 'service' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    Trabajo
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtraType('part')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      extraType === 'part' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                    }`}
                  >
                    Repuesto
                  </button>
                </div>
              </div>

              {extraType === 'service' ? (
                <>
                  <input
                    type="text"
                    value={extraDesc}
                    onChange={(e) => setExtraDesc(e.target.value)}
                    placeholder="Descripción del trabajo adicional..."
                    className={INPUT_CLS}
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="1"
                      value={extraQty}
                      onChange={(e) => setExtraQty(e.target.value)}
                      placeholder="Cant."
                      className={`${INPUT_CLS} font-mono`}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={extraPrice}
                      onChange={(e) => setExtraPrice(e.target.value)}
                      placeholder="Precio USD"
                      className={`${INPUT_CLS} font-mono font-semibold`}
                      required
                    />
                  </div>
                </>
              ) : (
                <div className="flex gap-2">
                  <select
                    value={extraPartId}
                    onChange={(e) => setExtraPartId(e.target.value)}
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-xs bg-white"
                  >
                    {inventory.length === 0 && (
                      <option value="">Sin repuestos en almacén</option>
                    )}
                    {inventory.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name} ({formatUsd(inv.priceUsd)} · Stock: {inv.stock})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={extraQty}
                    onChange={(e) => setExtraQty(e.target.value)}
                    className="w-16 px-2 py-2 border border-zinc-300 rounded-lg font-mono text-xs font-semibold bg-white"
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs cursor-pointer"
              >
                Sumar a la orden
              </button>
            </form>

            {/* Register deposit */}
            {remainingUsd > 0 && (
              <form
                onSubmit={handleDepositSubmit}
                className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-800">Registrar abono parcial</span>
                  <button
                    type="button"
                    onClick={() => setDepositUsd(remainingUsd.toFixed(2))}
                    className="text-amber-700 font-semibold hover:underline cursor-pointer"
                  >
                    Pagar saldo ({formatUsd(remainingUsd)})
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={remainingUsd}
                    value={depositUsd}
                    onChange={(e) => setDepositUsd(e.target.value)}
                    placeholder="Monto USD"
                    className={`${INPUT_CLS} font-mono font-semibold`}
                    required
                  />
                  <select
                    value={depositMethod}
                    onChange={(e) => setDepositMethod(e.target.value as NonCreditPaymentMethod)}
                    className={SELECT_CLS}
                  >
                    {NON_CREDIT_PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                    Fecha del abono (admite fechas anteriores)
                  </label>
                  <input
                    type="date"
                    value={depositDate}
                    onChange={(e) => setDepositDate(e.target.value)}
                    className={`${INPUT_CLS} font-mono`}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs cursor-pointer"
                >
                  Registrar abono
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => onDeleteOrder(order)}
              className="w-full py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Cancelar / eliminar orden
            </button>
          </div>
        )}

        {tab === 'fotos' && (
          <div className="space-y-4">
            {(['before', 'after'] as const).map((type) => (
              <div
                key={type}
                className="p-4 bg-white rounded-xl border border-zinc-200 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-700">
                    {type === 'before'
                      ? 'Antes (recepción de pieza)'
                      : 'Después (trabajo terminado)'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {order.photos?.[type] && (
                      <button
                        type="button"
                        onClick={() => onSetPhoto(order.id, type, null)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Eliminar foto"
                        aria-label="Eliminar foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <label className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer">
                      {isCompressing ? 'Optimizando...' : 'Subir foto'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isCompressing}
                        onChange={(e) => {
                          handlePhotoSelect(type, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
                {order.photos?.[type] ? (
                  <img
                    src={order.photos[type]!}
                    alt={type === 'before' ? 'Foto antes' : 'Foto después'}
                    className="w-full h-48 object-cover rounded-lg border border-zinc-200"
                  />
                ) : (
                  <div className="h-28 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center text-zinc-400 text-xs">
                    <Camera className="w-5 h-5 mb-1" />
                    Sin foto cargada (se comprime automáticamente)
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'consumo' && (
          <div className="space-y-4">
            <form
              onSubmit={handleConsumptionSubmit}
              className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3"
            >
              <div className="text-xs font-bold text-zinc-800">
                Descontar material consumido
              </div>
              <select
                value={consumptionPartId}
                onChange={(e) => setConsumptionPartId(e.target.value)}
                className={SELECT_CLS}
              >
                {inventory.length === 0 && (
                  <option value="">Sin repuestos en almacén</option>
                )}
                {inventory.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.name} (Stock: {inv.stock} · Costo: {formatUsd(inv.costUsd)})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  value={consumptionQty}
                  onChange={(e) => setConsumptionQty(e.target.value)}
                  className="w-24 px-3 py-2 border border-zinc-300 rounded-lg font-mono text-sm font-semibold bg-white"
                />
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs cursor-pointer"
                >
                  Descontar del almacén
                </button>
              </div>
            </form>

            <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-2 text-xs">
              <div className="font-semibold text-zinc-500">Materiales registrados</div>
              {order.internalConsumption.length === 0 ? (
                <p className="text-zinc-500">Sin consumos internos registrados.</p>
              ) : (
                order.internalConsumption.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <span className="text-zinc-800">
                      <strong className="font-mono text-zinc-900 mr-1.5">{c.qty}x</strong>
                      {c.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-amber-700 font-semibold tabular-nums">
                        -{formatUsd(c.qty * c.costUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveConsumption(order.id, c)}
                        className="text-zinc-400 hover:text-red-600 cursor-pointer"
                        title="Eliminar y devolver al almacén"
                        aria-label="Devolver material al almacén"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                <TrendingUp className="w-4 h-4" />
                Rentabilidad estimada
              </div>
              <div className="flex justify-between text-xs font-mono text-zinc-300 tabular-nums">
                <span>Ingreso bruto</span>
                <span>{formatUsd(totalUsd)}</span>
              </div>
              <div className="flex justify-between text-xs font-mono text-amber-300 tabular-nums">
                <span>Costo consumo interno</span>
                <span>-{formatUsd(consumptionCostUsd)}</span>
              </div>
              <div className="border-t border-white/15 pt-2 flex justify-between font-mono text-base font-bold text-emerald-400 tabular-nums">
                <span>Ganancia neta</span>
                <span>{formatUsd(totalUsd - consumptionCostUsd)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
