import { useEffect, useState } from 'react';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { INPUT_CLS } from '../../data/initialData';
import { formatBsDirect, formatUsd } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface RateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  exchangeRate: number;
  bcvStatus: 'loading' | 'connected' | 'manual';
  bcvUpdatedAt: string;
  isSyncing: boolean;
  onSync: () => void;
  onSaveManual: (rate: number) => void;
}

export function RateDrawer({
  isOpen,
  onClose,
  exchangeRate,
  bcvStatus,
  bcvUpdatedAt,
  isSyncing,
  onSync,
  onSaveManual,
}: RateDrawerProps) {
  const [tempRate, setTempRate] = useState(exchangeRate.toFixed(2));
  const [calcUsd, setCalcUsd] = useState('10');
  const [calcBs, setCalcBs] = useState((10 * exchangeRate).toFixed(2));

  useEffect(() => {
    setTempRate(exchangeRate.toFixed(2));
    const parsedUsd = parseFloat(calcUsd);
    if (!Number.isNaN(parsedUsd)) {
      setCalcBs((parsedUsd * exchangeRate).toFixed(2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exchangeRate, isOpen]);

  const handleUsdChange = (val: string) => {
    setCalcUsd(val);
    const num = parseFloat(val);
    setCalcBs(Number.isNaN(num) ? '' : (num * exchangeRate).toFixed(2));
  };

  const handleBsChange = (val: string) => {
    setCalcBs(val);
    const num = parseFloat(val);
    setCalcUsd(Number.isNaN(num) || exchangeRate <= 0 ? '' : (num / exchangeRate).toFixed(2));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(tempRate);
    if (!parsed || parsed <= 0) return;
    onSaveManual(parsed);
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Tasa oficial BCV y calculadora"
      subtitle="Sincronización automática o ajuste manual de respaldo"
    >
      <div className="space-y-5">
        <div className="p-5 bg-white rounded-xl border border-zinc-200 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-500">Estado de sincronización</span>
            <span
              className={`font-semibold ${
                bcvStatus === 'connected' ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {bcvStatus === 'connected'
                ? 'Conectado al BCV'
                : bcvStatus === 'loading'
                ? 'Consultando...'
                : 'Modo manual'}
            </span>
          </div>
          <div className="font-mono text-3xl font-bold text-zinc-900 tabular-nums">
            1 USD = {exchangeRate.toFixed(2)} Bs
          </div>
          {bcvUpdatedAt && (
            <p className="text-xs text-zinc-500">Última actualización: {bcvUpdatedAt}</p>
          )}
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            className="w-full py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-amber-400 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Consultando BCV...' : 'Sincronizar con BCV ahora'}
          </button>
        </div>

        {/* Quick two-way counter calculator */}
        <div className="p-5 bg-white rounded-xl border border-zinc-200 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-800">
            <ArrowLeftRight className="w-4 h-4 text-amber-600" />
            Calculadora rápida de mostrador
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">Dólares (USD)</label>
              <input
                type="number"
                step="0.01"
                value={calcUsd}
                onChange={(e) => handleUsdChange(e.target.value)}
                className={`${INPUT_CLS} font-mono font-semibold`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">Bolívares (Bs)</label>
              <input
                type="number"
                step="0.01"
                value={calcBs}
                onChange={(e) => handleBsChange(e.target.value)}
                className={`${INPUT_CLS} font-mono font-semibold`}
              />
            </div>
          </div>
          <p className="text-xs text-zinc-500 font-mono tabular-nums text-right">
            {formatUsd(parseFloat(calcUsd) || 0)} = {formatBsDirect(parseFloat(calcBs) || 0)}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 bg-white p-5 rounded-xl border border-zinc-200"
        >
          <label className="block text-xs font-semibold text-zinc-700">
            Ajuste manual (Bs por 1 USD)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={tempRate}
            onChange={(e) => setTempRate(e.target.value)}
            className={`${INPUT_CLS} font-mono text-lg font-bold`}
            required
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            Guardar tasa manual
          </button>
        </form>
      </div>
    </Drawer>
  );
}
