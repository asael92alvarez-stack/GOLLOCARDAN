import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  CATEGORIES,
  INPUT_CLS,
  NON_CREDIT_PAYMENT_METHODS,
  PAYMENT_METHODS,
  SELECT_CLS,
} from '../../data/initialData';
import type {
  Client,
  InventoryItem,
  NonCreditPaymentMethod,
  PaymentMethod,
  Quote,
  WorkshopConfig,
  WorkshopOrder,
} from '../../types';
import {
  calcDepositsTotal,
  calcItemsTotal,
  formatBs,
  formatUsd,
  getTodayIsoDate,
} from '../../utils/format';
import { Drawer } from '../ui/Drawer';

/* ---------------- APPROVE QUOTE DRAWER ---------------- */
interface ApproveQuoteDrawerProps {
  quote: Quote | null;
  config: WorkshopConfig;
  onClose: () => void;
  onConfirm: (payload: {
    quote: Quote;
    technician: string;
    depositUsd: number;
    method: NonCreditPaymentMethod;
    depositDateIso?: string;
  }) => void;
}

export function ApproveQuoteDrawer({
  quote,
  config,
  onClose,
  onConfirm,
}: ApproveQuoteDrawerProps) {
  const [depositUsd, setDepositUsd] = useState('0');
  const [method, setMethod] = useState<NonCreditPaymentMethod>('USD Efectivo');
  const [depositDate, setDepositDate] = useState(getTodayIsoDate);
  const [technician, setTechnician] = useState(config.technicians[0] || 'Sin asignar');

  useEffect(() => {
    if (quote) {
      setDepositUsd('0');
      setMethod('USD Efectivo');
      setDepositDate(getTodayIsoDate());
      setTechnician(config.technicians[0] || 'Sin asignar');
    }
  }, [quote, config.technicians]);

  if (!quote) return null;
  const totalUsd = calcItemsTotal(quote.items);

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Aprobar y enviar a taller"
      subtitle={`${quote.id} · ${quote.clientName}`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm({
            quote,
            technician,
            depositUsd: Math.min(totalUsd, Math.max(0, parseFloat(depositUsd) || 0)),
            method,
            depositDateIso: depositDate,
          });
        }}
        className="space-y-4"
      >
        <div className="p-4 bg-white rounded-xl border border-zinc-200 flex justify-between items-center">
          <span className="text-xs font-medium text-zinc-500">Total presupuesto</span>
          <span className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
            {formatUsd(totalUsd)}
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Técnico responsable
          </label>
          <select
            value={technician}
            onChange={(e) => setTechnician(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="Sin asignar">Sin asignar</option>
            {config.technicians.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Anticipo / abono inicial (USD) — opcional
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            max={totalUsd}
            value={depositUsd}
            onChange={(e) => setDepositUsd(e.target.value)}
            className={`${INPUT_CLS} font-mono text-lg font-bold`}
          />
        </div>

        {(parseFloat(depositUsd) || 0) > 0 && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Método de pago del anticipo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {NON_CREDIT_PAYMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`p-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      method === m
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
                Fecha del anticipo (admite fechas anteriores)
              </label>
              <input
                type="date"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
                className={`${INPUT_CLS} font-mono`}
                required
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
        >
          Confirmar y crear orden en taller
        </button>
      </form>
    </Drawer>
  );
}

/* ---------------- DISPATCH DRAWER (WITH STOCK WARNING) ---------------- */
interface DispatchDrawerProps {
  order: WorkshopOrder | null;
  inventory: InventoryItem[];
  exchangeRate: number;
  onClose: () => void;
  onConfirm: (order: WorkshopOrder, method: PaymentMethod, dateIso?: string) => void;
}

export function DispatchDrawer({
  order,
  inventory,
  exchangeRate,
  onClose,
  onConfirm,
}: DispatchDrawerProps) {
  const [method, setMethod] = useState<PaymentMethod>('USD Efectivo');
  const [dispatchDate, setDispatchDate] = useState(getTodayIsoDate);

  useEffect(() => {
    if (order) {
      setMethod('USD Efectivo');
      setDispatchDate(getTodayIsoDate());
    }
  }, [order]);

  if (!order) return null;

  const totalUsd = calcItemsTotal(order.items);
  const paidUsd = calcDepositsTotal(order.deposits);
  const remainingUsd = Math.max(0, totalUsd - paidUsd);

  // Check if any part line item exceeds current warehouse stock
  const partShortages = order.items
    .filter((i) => i.type === 'part' && i.inventoryId)
    .reduce<{ name: string; needed: number; available: number }[]>((acc, item) => {
      const inv = inventory.find((x) => x.id === item.inventoryId);
      if (!inv) return acc;
      const needed = order.items
        .filter((x) => x.inventoryId === inv.id)
        .reduce((s, x) => s + Number(x.qty || 0), 0);
      if (needed > inv.stock && !acc.some((a) => a.name === inv.name)) {
        acc.push({ name: inv.name, needed, available: inv.stock });
      }
      return acc;
    }, []);

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Procesar despacho"
      subtitle={`${order.id} · ${order.clientName}`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(order, method, dispatchDate);
        }}
        className="space-y-4"
      >
        {partShortages.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Advertencia de stock insuficiente
            </div>
            {partShortages.map((s) => (
              <p key={s.name}>
                {s.name}: requiere {s.needed} uds, disponibles {s.available}. El stock quedará en 0 al despachar.
              </p>
            ))}
          </div>
        )}

        <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-2 text-xs font-mono tabular-nums">
          <div className="flex justify-between">
            <span className="font-sans font-medium text-zinc-500">Total orden</span>
            <span className="font-bold text-zinc-900">{formatUsd(totalUsd)}</span>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span className="font-sans font-medium">Abonado previo</span>
            <span>-{formatUsd(paidUsd)}</span>
          </div>
          <div className="border-t border-zinc-100 pt-2.5 flex justify-between text-base font-bold">
            <span className="font-sans text-zinc-900">Resta por cobrar</span>
            <span className="text-amber-700">{formatUsd(remainingUsd)}</span>
          </div>
          <div className="text-right text-[11px] text-zinc-500">
            {formatBs(remainingUsd, exchangeRate)}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-2">
            Método de pago del saldo restante
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`p-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  method === m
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
            {method === 'Crédito'
              ? 'Fecha de la venta a crédito (admite fechas anteriores)'
              : 'Fecha del despacho (admite fechas anteriores)'}
          </label>
          <input
            type="date"
            value={dispatchDate}
            onChange={(e) => setDispatchDate(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Confirmar despacho y generar nota
        </button>
      </form>
    </Drawer>
  );
}

/* ---------------- INVENTORY PART DRAWER ---------------- */
interface PartDrawerProps {
  isOpen: boolean;
  editingPart: InventoryItem | null;
  onClose: () => void;
  onSave: (editingId: string | null, data: Omit<InventoryItem, 'id'>) => void;
}

export function PartDrawer({ isOpen, editingPart, onClose, onSave }: PartDrawerProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Crucetas y Cardanes');
  const [stock, setStock] = useState('5');
  const [minStock, setMinStock] = useState('3');
  const [costUsd, setCostUsd] = useState('');
  const [priceUsd, setPriceUsd] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingPart) {
      setSku(editingPart.sku);
      setName(editingPart.name);
      setCategory(editingPart.category);
      setStock(String(editingPart.stock));
      setMinStock(String(editingPart.minStock));
      setCostUsd(String(editingPart.costUsd));
      setPriceUsd(String(editingPart.priceUsd));
    } else {
      setSku('');
      setName('');
      setCategory('Crucetas y Cardanes');
      setStock('5');
      setMinStock('3');
      setCostUsd('');
      setPriceUsd('');
    }
  }, [isOpen, editingPart]);

  const parsedCost = parseFloat(costUsd) || 0;
  const parsedPrice = parseFloat(priceUsd) || 0;
  const marginPct = parsedPrice > 0 ? Math.round(((parsedPrice - parsedCost) / parsedPrice) * 100) : 0;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={editingPart ? 'Editar repuesto' : 'Agregar repuesto o insumo'}
      subtitle="Crucetas, electrodos, discos, rodamientos o barras"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(editingPart?.id ?? null, {
            sku: sku.trim().toUpperCase(),
            name: name.trim(),
            category,
            stock: Math.max(0, parseInt(stock, 10) || 0),
            minStock: Math.max(1, parseInt(minStock, 10) || 1),
            costUsd: parsedCost,
            priceUsd: parsedPrice,
          });
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Código SKU</label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Ej: CRU-S8-3510"
              className={`${INPUT_CLS} font-mono uppercase`}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={SELECT_CLS}
            >
              {CATEGORIES.filter((c) => c !== 'Todos').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Nombre del repuesto / insumo
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Cruceta Cardán Serie 8"
            className={INPUT_CLS}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Costo (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={costUsd}
              onChange={(e) => setCostUsd(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Precio venta (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={priceUsd}
              onChange={(e) => setPriceUsd(e.target.value)}
              className={`${INPUT_CLS} font-mono font-bold`}
              required
            />
          </div>
        </div>

        {parsedPrice > 0 && (
          <p className="text-xs font-mono text-zinc-600">
            Margen estimado:{' '}
            <strong className={marginPct >= 0 ? 'text-emerald-700' : 'text-red-600'}>
              {marginPct}% ({formatUsd(parsedPrice - parsedCost)} por unidad)
            </strong>
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock actual</label>
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock mínimo</label>
            <input
              type="number"
              min="1"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
        >
          {editingPart ? 'Guardar cambios' : 'Guardar repuesto'}
        </button>
      </form>
    </Drawer>
  );
}

/* ---------------- RESTOCK DRAWER ---------------- */
interface RestockDrawerProps {
  part: InventoryItem | null;
  onClose: () => void;
  onConfirm: (part: InventoryItem, addQty: number, newCostUsd: number) => void;
}

export function RestockDrawer({ part, onClose, onConfirm }: RestockDrawerProps) {
  const [qty, setQty] = useState('5');
  const [cost, setCost] = useState('');

  useEffect(() => {
    if (part) {
      setQty('5');
      setCost(String(part.costUsd));
    }
  }, [part]);

  if (!part) return null;

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Reponer mercancía"
      subtitle={`${part.sku} · ${part.name}`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const addQty = parseInt(qty, 10);
          if (!addQty || addQty <= 0) return;
          const updatedCost =
            cost !== '' && !Number.isNaN(parseFloat(cost)) ? parseFloat(cost) : part.costUsd;
          onConfirm(part, addQty, updatedCost);
        }}
        className="space-y-4"
      >
        <div className="p-4 bg-white rounded-xl border border-zinc-200 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">Stock actual</span>
          <span className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
            {part.stock} uds
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
            Cantidad recibida
          </label>
          <div className="flex gap-2 mb-2">
            {[5, 10, 20].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQty(String(preset))}
                className="px-3 py-1.5 rounded-lg bg-zinc-200 hover:bg-zinc-300 font-mono text-xs font-semibold cursor-pointer"
              >
                +{preset}
              </button>
            ))}
          </div>
          <input
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className={`${INPUT_CLS} font-mono text-lg font-bold`}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Costo unitario (USD) — opcional
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
        >
          Confirmar entrada al almacén
        </button>
      </form>
    </Drawer>
  );
}

/* ---------------- CLIENT FORM DRAWER (CREATE / EDIT) ---------------- */
interface ClientFormDrawerProps {
  isOpen: boolean;
  editingClient: Client | null;
  onClose: () => void;
  onSave: (
    editingId: string | null,
    data: { name: string; rif: string; phone: string; equipmentHistory: string[]; balanceUsd: number }
  ) => void;
}

export function ClientFormDrawer({
  isOpen,
  editingClient,
  onClose,
  onSave,
}: ClientFormDrawerProps) {
  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [phone, setPhone] = useState('');
  const [equipment, setEquipment] = useState('');
  const [balanceUsd, setBalanceUsd] = useState('0');

  useEffect(() => {
    if (!isOpen) return;
    if (editingClient) {
      setName(editingClient.name);
      setRif(editingClient.rif);
      setPhone(editingClient.phone);
      setEquipment(editingClient.equipmentHistory.join(', '));
      setBalanceUsd(String(editingClient.balanceUsd));
    } else {
      setName('');
      setRif('');
      setPhone('');
      setEquipment('');
      setBalanceUsd('0');
    }
  }, [isOpen, editingClient]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={editingClient ? 'Editar cliente' : 'Registrar cliente / finca'}
      subtitle="Productores, fincas o empresas agrícolas"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const equipmentHistory = equipment
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          onSave(editingClient?.id ?? null, {
            name: name.trim(),
            rif: rif.trim().toUpperCase() || 'N/A',
            phone: phone.trim() || 'Sin teléfono',
            equipmentHistory,
            balanceUsd: Math.max(0, parseFloat(balanceUsd) || 0),
          });
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Nombre / razón social / finca
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Agropecuaria Santa Rosa C.A."
            className={INPUT_CLS}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">RIF / cédula</label>
            <input
              type="text"
              value={rif}
              onChange={(e) => setRif(e.target.value)}
              placeholder="J-12345678-9"
              className={`${INPUT_CLS} font-mono uppercase`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Teléfono / WhatsApp
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="04141234567"
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Maquinaria / implementos (separados por coma)
          </label>
          <input
            type="text"
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
            placeholder="Ej: Tractor New Holland TS6020, Rastra 24 Discos"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Saldo pendiente (USD)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={balanceUsd}
            onChange={(e) => setBalanceUsd(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
        >
          {editingClient ? 'Guardar cambios' : 'Guardar cliente'}
        </button>
      </form>
    </Drawer>
  );
}

/* ---------------- CLIENT PAYMENT DRAWER ---------------- */
interface ClientPaymentDrawerProps {
  client: Client | null;
  onClose: () => void;
  onConfirm: (
    client: Client,
    amountUsd: number,
    method: NonCreditPaymentMethod,
    dateIso?: string
  ) => void;
}

export function ClientPaymentDrawer({
  client,
  onClose,
  onConfirm,
}: ClientPaymentDrawerProps) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<NonCreditPaymentMethod>('USD Efectivo');
  const [paymentDate, setPaymentDate] = useState(getTodayIsoDate);

  useEffect(() => {
    if (client) {
      setAmount(client.balanceUsd.toFixed(2));
      setMethod('USD Efectivo');
      setPaymentDate(getTodayIsoDate());
    }
  }, [client]);

  if (!client) return null;

  return (
    <Drawer
      isOpen
      onClose={onClose}
      title="Registrar abono a cuenta"
      subtitle={client.name}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const amt = parseFloat(amount);
          if (!amt || amt <= 0) return;
          onConfirm(client, Math.min(amt, client.balanceUsd), method, paymentDate);
        }}
        className="space-y-4"
      >
        <div className="p-4 bg-white rounded-xl border border-zinc-200 flex justify-between items-center">
          <span className="text-xs font-medium text-zinc-500">Saldo actual</span>
          <span className="font-mono text-lg font-bold text-amber-700 tabular-nums">
            {formatUsd(client.balanceUsd)}
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Monto del abono (USD)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={client.balanceUsd}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${INPUT_CLS} font-mono text-lg font-bold`}
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Método de pago
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as NonCreditPaymentMethod)}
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
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Fecha del abono (admite fechas anteriores)
          </label>
          <input
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
        >
          Confirmar abono
        </button>
      </form>
    </Drawer>
  );
}
