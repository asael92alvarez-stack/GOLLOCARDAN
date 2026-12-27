import { useMemo, useState } from 'react';
import {
  Download,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { CATEGORIES, INPUT_CLS } from '../../data/initialData';
import type { InventoryItem } from '../../types';
import { downloadCsv, formatBs, formatUsd } from '../../utils/format';

interface InventoryViewProps {
  inventory: InventoryItem[];
  exchangeRate: number;
  onNewPart: () => void;
  onEditPart: (item: InventoryItem) => void;
  onRestock: (item: InventoryItem) => void;
  onOpenPos: () => void;
}

export function InventoryView({
  inventory,
  exchangeRate,
  onNewPart,
  onEditPart,
  onRestock,
  onOpenPos,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const valuation = useMemo(() => {
    return inventory.reduce(
      (acc, item) => {
        const qty = Math.max(0, Number(item.stock) || 0);
        acc.totalUnits += qty;
        acc.costUsd += qty * Number(item.costUsd || 0);
        acc.retailUsd += qty * Number(item.priceUsd || 0);
        if (item.stock <= item.minStock) acc.lowCount += 1;
        return acc;
      },
      { totalUnits: 0, costUsd: 0, retailUsd: 0, lowCount: 0 }
    );
  }, [inventory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchCat = category === 'Todos' || item.category === category;
      const matchLow = !onlyLowStock || item.stock <= item.minStock;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchLow && matchQuery;
    });
  }, [inventory, category, onlyLowStock, search]);

  const handleExportCsv = () => {
    downloadCsv(
      `inventario_${new Date().toISOString().slice(0, 10)}.csv`,
      ['SKU', 'Nombre', 'Categoría', 'Stock', 'Mínimo', 'Costo USD', 'Precio Venta USD', 'Margen %'],
      filtered.map((item) => {
        const margin =
          item.priceUsd > 0 ? ((item.priceUsd - item.costUsd) / item.priceUsd) * 100 : 0;
        return [
          item.sku,
          item.name,
          item.category,
          item.stock,
          item.minStock,
          item.costUsd.toFixed(2),
          item.priceUsd.toFixed(2),
          margin.toFixed(1),
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
            Control de Existencias
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
            Almacén de Repuestos e Insumos
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Repón mercancía de proveedores, edita precios o realiza ventas rápidas en mostrador.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2.5 rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 font-bold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={onOpenPos}
            className="btn-machined-emerald px-3.5 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-100" />
            Venta Mostrador
          </button>
          <button
            type="button"
            onClick={onNewPart}
            className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Agregar Repuesto
          </button>
        </div>
      </div>

      {/* Valuation summary bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="premium-card rounded-2xl p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            Unidades en Stock
          </span>
          <div className="font-mono text-xl font-black text-zinc-900 mt-1 tabular-nums">
            {valuation.totalUnits}
          </div>
        </div>
        <div className="premium-card rounded-2xl p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            Inversión (Costo)
          </span>
          <div className="font-mono text-xl font-black text-zinc-900 mt-1 tabular-nums">
            {formatUsd(valuation.costUsd)}
          </div>
        </div>
        <div className="premium-card rounded-2xl p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            Valor Venta Est.
          </span>
          <div className="font-mono text-xl font-black text-emerald-700 mt-1 tabular-nums">
            {formatUsd(valuation.retailUsd)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOnlyLowStock((prev) => !prev)}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            onlyLowStock
              ? 'bg-orange-50 border-orange-400 shadow-sm'
              : 'premium-card'
          }`}
        >
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            Stock Crítico
          </span>
          <div className="font-mono text-xl font-black text-orange-600 mt-1 tabular-nums">
            {valuation.lowCount} {onlyLowStock ? '• ACTIVO' : ''}
          </div>
        </button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o código SKU..."
            className={`${INPUT_CLS} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer ${
                category === cat
                  ? 'bg-zinc-900 text-amber-400 shadow-xs'
                  : 'bg-white/90 text-zinc-600 border border-zinc-200 hover:border-zinc-300 hover:text-zinc-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="premium-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#0e1117] to-[#171c26] text-zinc-200 font-mono text-[10px] uppercase tracking-[0.14em]">
                  <th className="px-4 py-3 font-bold">SKU</th>
                  <th className="px-4 py-3 font-bold">Repuesto / Insumo</th>
                  <th className="px-4 py-3 font-bold">Categoría</th>
                  <th className="px-4 py-3 font-bold text-right">Stock</th>
                  <th className="px-4 py-3 font-bold text-right">Mín.</th>
                  <th className="px-4 py-3 font-bold text-right">Costo USD</th>
                  <th className="px-4 py-3 font-bold text-right">Precio USD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center">
                    <Package className="w-8 h-8 mx-auto text-zinc-300 mb-2" />
                    <p className="font-bold text-zinc-800 uppercase text-xs tracking-wide">
                      Tabla de inventario lista para cargar datos
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 mb-4">
                      {search || category !== 'Todos' || onlyLowStock
                        ? 'Ningún repuesto coincide con el filtro actual.'
                        : 'Agrega tus repuestos, electrodos, discos o materiales de torno.'}
                    </p>
                    {!search && category === 'Todos' && !onlyLowStock && (
                      <button
                        type="button"
                        onClick={onNewPart}
                        className="btn-steel-sheen btn-machined-gold px-4 py-2 rounded-xl font-extrabold uppercase text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        Agregar primer repuesto
                      </button>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isLow = item.stock <= item.minStock;
            const marginPct =
              item.priceUsd > 0 ? Math.round(((item.priceUsd - item.costUsd) / item.priceUsd) * 100) : 0;
            const stockRatio = Math.min(
              100,
              Math.round((item.stock / Math.max(item.minStock * 2, 1)) * 100)
            );
            return (
              <div
                key={item.id}
                className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-3.5 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="font-mono text-[11px] font-bold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 rounded-md">
                      {item.sku}
                    </span>
                    {isLow ? (
                      <span className="font-mono text-[10px] font-bold uppercase bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-full">
                        Stock Bajo
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Óptimo
                      </span>
                    )}
                  </div>
                  <h3 className="font-extrabold text-sm text-zinc-900 leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">{item.category}</p>
                </div>

                <div className="space-y-3 border-t border-zinc-100 pt-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="font-mono text-xl font-black text-zinc-900 tabular-nums">
                        {formatUsd(item.priceUsd)}
                      </div>
                      <div className="font-mono text-xs text-zinc-500 tabular-nums">
                        {formatBs(item.priceUsd, exchangeRate)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-mono text-sm font-black tabular-nums ${
                          isLow ? 'text-orange-600' : 'text-emerald-700'
                        }`}
                      >
                        {item.stock} UDS
                      </div>
                      <div className="font-mono text-[11px] text-zinc-400">
                        COSTO {formatUsd(item.costUsd)} • {marginPct}%
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isLow
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                          : 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                      }`}
                      style={{ width: `${stockRatio}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onRestock(item)}
                      className="btn-machined-dark py-2 px-2.5 rounded-xl text-amber-400 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      + Reponer
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditPart(item)}
                      className="py-2 px-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
