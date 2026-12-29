import { useCallback, useEffect, useState } from 'react';
import { getCurrentDateStr, getCurrentTimeStr } from '../utils/format';
import { playWorkshopSound } from '../utils/sound';

export type BcvStatus = 'loading' | 'connected' | 'manual';

interface UseBcvRateOptions {
  isAuthenticated: boolean;
  soundEnabled: boolean;
  setExchangeRate: (rate: number) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function useBcvRate({
  isAuthenticated,
  soundEnabled,
  setExchangeRate,
  showToast,
}: UseBcvRateOptions) {
  const [bcvStatus, setBcvStatus] = useState<BcvStatus>('loading');
  const [bcvUpdatedAt, setBcvUpdatedAt] = useState('');
  const [isSyncingBcv, setIsSyncingBcv] = useState(false);

  const fetchBcvRate = useCallback(
    async (silent = false) => {
      setIsSyncingBcv(true);
      try {
        const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
        if (!res.ok) throw new Error('API BCV error');
        const data = await res.json();
        const rate = Number(data?.promedio || data?.venta || data?.compra);
        if (!rate || Number.isNaN(rate)) throw new Error('Invalid rate');
        setExchangeRate(rate);
        setBcvStatus('connected');
        setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()}`);
        if (!silent) {
          playWorkshopSound('success', soundEnabled);
          showToast(`Tasa BCV sincronizada: ${rate.toFixed(2)} Bs/$`);
        }
      } catch {
        setBcvStatus('manual');
        if (!silent) {
          showToast('No se pudo conectar al BCV. Puedes ajustar la tasa manualmente.', 'error');
        }
      } finally {
        setIsSyncingBcv(false);
      }
    },
    [setExchangeRate, showToast, soundEnabled]
  );

  useEffect(() => {
    if (isAuthenticated) {
      void fetchBcvRate(true);
    }
  }, [isAuthenticated, fetchBcvRate]);

  const markManualRate = useCallback(() => {
    setBcvStatus('manual');
    setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()} (Manual)`);
  }, []);

  const restoreStatusSnapshot = useCallback((status: BcvStatus, updatedAt: string) => {
    setBcvStatus(status);
    setBcvUpdatedAt(updatedAt);
  }, []);

  return {
    bcvStatus,
    bcvUpdatedAt,
    isSyncingBcv,
    fetchBcvRate,
    markManualRate,
    restoreStatusSnapshot,
  };
}
