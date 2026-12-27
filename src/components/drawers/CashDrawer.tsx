import { useState } from 'react';
import { ArrowDownCircle, Download, RotateCcw, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, INPUT_CLS, NON_CREDIT_PAYMENT_METHODS, SELECT_CLS } from '../../data/initialData';
import type { CashExpense, CashMovement, NonCreditPaymentMethod } from '../../types';
import { downloadCsv, formatBs, formatUsd } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface CashMethodSummary {
  method: string;
  inUsd: number;
  outUsd: number;
  netUsd: number;
}

interface CashDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  exchangeRate: number;
  cashMovements: CashMovement[];
  cashExpenses: CashExpense[];
  cashSummaryByMethod: CashMethodSummary[];
  dailyCashInUsd: number;
  dailyExpensesUsd: number;
  dailyNetCashUsd: number;
  onAddExpense: (payload: {
    concept: string;
    category: string;
    method: NonCreditPaymentMethod;
    amountUsd: number;
  }) => void;
  onDeleteExpense: (expense: CashExpense) => void;
  onResetDay: () => void;
}

export function CashDrawer({
  isOpen,
  onClose,
  exchangeRate,
  cashMovements,
  cashExpenses,
  cashSummaryByMethod,
  dailyCashInUsd,
  dailyExpensesUsd,
  dailyNetCashUsd,
  onAddExpense,
  onDeleteExpense,
  onResetDay,
}: CashDrawerProps) {
  const [tab, setTab] = useState<'resumen' | 'ingresos' | 'gastos'>('resumen');
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [method, setMethod] = useState<NonCreditPaymentMethod>('USD Efectivo');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!concept.trim() || !amt || amt <= 0) return;
    onAddExpense({ concept: concept.trim(), category, method, amountUsd: amt });
    setConcept('');
    setAmount('');
  };

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ...cashMovements.map((m) => ['Ingreso', m.date || '', m.time, m.concept, 'Cobro', m.method, m.amountUsd.toFixed(2)]),
      ...cashExpenses.map((e) => ['Egreso', e.date || '', e.time, e.concept, e.category, e.method, (-e.amountUsd).toFixed(2)]),
    ];
    downloadCsv(
      `caja_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Tipo', 'Fecha', 'Hora', 'Concepto', 'Categoría', 'Método', 'Monto USD'],
      rows
    );
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Cierre de caja y gastos"
      subtitle="Ingresos menos egresos del turno actual"
    >
      <div className="space-y-4">
        {/* Net summary */}
        <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs text-zinc-400">Saldo real en caja</span>
              <div className="font-mono text-2xl font-bold text-amber-400 tabular-nums mt-0.5">
                {formatUsd(dailyNetCashUsd)}
              </div>
            </div>
            <div className="text-right font-mono text-xs text-zinc-300 tabular-nums">
              {formatBs(dailyNetCashUsd, exchangeRate)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10 font-mono text-xs tabular-nums">
            <div className="text-emerald-400">Ingresos: +{formatUsd(dailyCashInUsd)}</div>
            <div className="text-red-400 text-right">Gastos: -{formatUsd(dailyExpensesUsd)}</div>
          </div>
        </div>

        {/* Utility actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={cashMovements.length === 0 && cashExpenses.length === 0}
            className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onResetDay}
            disabled={cashMovements.length === 0 && cashExpenses.length === 0}
            className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-red-50 border border-zinc-200 hover:border-red-200 text-zinc-700 hover:text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Cerrar jornada
          </button>
        </div>

        {/* Internal tabs */}
        <div className="grid grid-cols-3 bg-zinc-200/70 p-1 rounded-lg">
          {[
            { id: 'resumen' as const, label: 'Resumen' },
            { id: 'ingresos' as const, label: `Ingresos (${cashMovements.length})` },
            { id: 'gastos' as const, label: `Gastos (${cashExpenses.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'resumen' && (
          <div className="grid grid-cols-2 gap-3">
            {cashSummaryByMethod.map((item) => (
              <div
                key={item.method}
                className="p-4 bg-white rounded-xl border border-zinc-200"
              >
                <div className="text-xs font-semibold text-zinc-700">{item.method}</div>
                <div className="font-mono text-lg font-bold text-zinc-900 mt-1 tabular-nums">
                  {formatUsd(item.netUsd)}
                </div>
                <div className="font-mono text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                  +{formatUsd(item.inUsd)} · -{formatUsd(item.outUsd)}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'ingresos' && (
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white overflow-hidden">
            {cashMovements.length === 0 ? (
              <p className="p-6 text-center text-xs text-zinc-500">Sin ingresos en esta jornada.</p>
            ) : (
              cashMovements.map((mov) => (
                <div key={mov.id} className="p-3.5 flex justify-between items-center gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-900 truncate">{mov.concept}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                      {mov.date ? `${mov.date} · ` : ''}{mov.time} · {mov.method}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                    +{formatUsd(mov.amountUsd)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'gastos' && (
          <div className="space-y-4">
            <form
              onSubmit={handleSubmit}
              className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3"
            >
              <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                <ArrowDownCircle className="w-4 h-4" />
                Registrar salida de caja
              </div>
              <input
                type="text"
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Ej: Recarga bombona oxígeno, discos, almuerzos..."
                className={INPUT_CLS}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={SELECT_CLS}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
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
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Monto USD"
                  className={`${INPUT_CLS} font-mono font-semibold`}
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Registrar
                </button>
              </div>
            </form>

            <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white overflow-hidden">
              {cashExpenses.length === 0 ? (
                <p className="p-6 text-center text-xs text-zinc-500">Sin gastos registrados.</p>
              ) : (
                cashExpenses.map((exp) => (
                  <div key={exp.id} className="p-3.5 flex justify-between items-center gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-900 truncate">{exp.concept}</div>
                      <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                        {exp.date ? `${exp.date} · ` : ''}{exp.time} · {exp.category} · {exp.method}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold text-red-600 tabular-nums">
                        -{formatUsd(exp.amountUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp)}
                        className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                        title="Eliminar gasto"
                        aria-label="Eliminar gasto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
