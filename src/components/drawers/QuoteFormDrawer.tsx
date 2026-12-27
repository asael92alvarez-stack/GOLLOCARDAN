import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { INPUT_CLS, SELECT_CLS } from '../../data/initialData';
import type { Client, InventoryItem, LineItem, Quote, QuoteStatus } from '../../types';
import { calcItemsTotal, formatBs, formatUsd } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface QuoteFormDrawerProps {
  isOpen: boolean;
  editingQuote: Quote | null;
  clients: Client[];
  inventory: InventoryItem[];
  exchangeRate: number;
  onClose: () => void;
  onSave: (payload: {
    editingId: string | null;
    clientId: string;
    machinery: string;
    notes: string;
    status: QuoteStatus;
    items: LineItem[];
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function QuoteFormDrawer({
  isOpen,
  editingQuote,
  clients,
  inventory,
  exchangeRate,
  onClose,
  onSave,
  onNotify,
}: QuoteFormDrawerProps) {
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [machinery, setMachinery] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<QuoteStatus>('Pendiente');
  const [items, setItems] = useState<LineItem[]>([
    { id: 'tmp-1', type: 'service', description: '', qty: 1, unitPriceUsd: 0 },
  ]);
  const [selectedPartId, setSelectedPartId] = useState(inventory[0]?.id || '');

  useEffect(() => {
    if (!isOpen) return;
    if (editingQuote) {
      setClientId(editingQuote.clientId);
      setMachinery(editingQuote.machinery || '');
      setNotes(editingQuote.notes || '');
      setStatus(editingQuote.status || 'Pendiente');
      setItems(editingQuote.items.map((it) => ({ ...it })));
    } else {
      setClientId(clients[0]?.id || '');
      setMachinery('');
      setNotes('');
      setStatus('Pendiente');
      setItems([
        { id: `tmp-${Date.now()}`, type: 'service', description: '', qty: 1, unitPriceUsd: 0 },
      ]);
    }
    setSelectedPartId(inventory[0]?.id || '');
  }, [isOpen, editingQuote, clients, inventory]);

  const addService = () => {
    setItems((prev) => [
      ...prev,
      { id: `srv-${Date.now()}`, type: 'service', description: '', qty: 1, unitPriceUsd: 0 },
    ]);
  };

  const addPart = () => {
    const part = inventory.find((i) => i.id === (selectedPartId || inventory[0]?.id));
    if (!part) return;
    setItems((prev) => [
      ...prev,
      {
        id: `prt-${Date.now()}`,
        type: 'part',
        inventoryId: part.id,
        description: part.name,
        qty: 1,
        unitPriceUsd: part.priceUsd,
      },
    ]);
  };

  const updateItem = (id: string, field: 'description' | 'qty' | 'unitPriceUsd', value: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, [field]: field === 'description' ? value : Number(value) }
          : it
      )
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.description.trim() !== '');
    if (validItems.length === 0) {
      onNotify('Agrega al menos un trabajo o repuesto válido', 'error');
      return;
    }
    if (!clientId) {
      onNotify('Crea o selecciona un cliente primero', 'error');
      return;
    }
    onSave({
      editingId: editingQuote?.id ?? null,
      clientId,
      machinery: machinery.trim(),
      notes: notes.trim() || 'Sin observaciones.',
      status,
      items: validItems,
    });
  };

  const totalUsd = calcItemsTotal(items);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={editingQuote ? `Editar cotización ${editingQuote.id}` : 'Nueva cotización'}
      subtitle="Trabajos con precio manual, maquinaria y repuestos"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Cliente / Finca
            </label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={SELECT_CLS}
              required
            >
              {clients.length === 0 && (
                <option value="">Sin clientes — registra uno primero</option>
              )}
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.rif})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as QuoteStatus)}
              className={SELECT_CLS}
            >
              <option value="Borrador">Borrador</option>
              <option value="Pendiente">Pendiente</option>
              <option value="Enviada">Enviada</option>
              <option value="Rechazada">Rechazada</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Maquinaria / implemento
          </label>
          <input
            type="text"
            value={machinery}
            onChange={(e) => setMachinery(e.target.value)}
            placeholder="Ej: Tractor John Deere 6110, Rastra 24 Discos..."
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Diagnóstico / observaciones
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe el daño o trabajo requerido..."
            className={INPUT_CLS}
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-700">Ítems de cotización</span>
            <button
              type="button"
              onClick={addService}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
            >
              + Trabajo libre
            </button>
          </div>

          {items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-white rounded-xl border border-zinc-200 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-zinc-500">
                  {item.type === 'service' ? 'Servicio de taller' : 'Repuesto'}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="text-zinc-400 hover:text-red-600 cursor-pointer"
                  aria-label="Eliminar ítem"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={item.description}
                onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                placeholder="Descripción del trabajo o repuesto"
                className={INPUT_CLS}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-0.5">Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                    className={`${INPUT_CLS} font-mono font-semibold`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-0.5">
                    Precio unitario (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.unitPriceUsd}
                    onChange={(e) => updateItem(item.id, 'unitPriceUsd', e.target.value)}
                    className={`${INPUT_CLS} font-mono font-semibold`}
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="p-3 bg-zinc-200/60 rounded-xl border border-dashed border-zinc-300 flex gap-2">
            <select
              value={selectedPartId}
              onChange={(e) => setSelectedPartId(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-zinc-300 text-xs bg-white"
            >
              {inventory.length === 0 && (
                <option value="">Sin repuestos en almacén</option>
              )}
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.name} ({formatUsd(inv.priceUsd)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addPart}
              className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs cursor-pointer shrink-0 whitespace-nowrap"
            >
              + Repuesto
            </button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-900 text-white flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-400">Total cotización</span>
          <div className="text-right font-mono tabular-nums">
            <div className="text-xl font-bold text-amber-400">{formatUsd(totalUsd)}</div>
            <div className="text-xs text-zinc-300">{formatBs(totalUsd, exchangeRate)}</div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
        >
          {editingQuote ? 'Guardar cambios' : 'Guardar cotización'}
        </button>
      </form>
    </Drawer>
  );
}
