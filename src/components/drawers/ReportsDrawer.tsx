import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Download,
  RefreshCw,
  Shield,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { SELECT_CLS } from '../../data/initialData';
import type {
  AuditLogEntry,
  CashClosure,
  Client,
  DeliveryNote,
  InventoryItem,
  UserRole,
  UserRoleEntry,
  WorkshopOrder,
} from '../../types';
import { downloadCsv, formatUsd } from '../../utils/format';
import { Drawer } from '../ui/Drawer';

interface ReportsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dispatches: DeliveryNote[];
  orders: WorkshopOrder[];
  inventory: InventoryItem[];
  clients: Client[];
  cashClosures: CashClosure[];
  userRole: UserRole;
  phase2Ready: boolean;
  isSupabaseMode: boolean;
  auditLogs: AuditLogEntry[];
  userRoles: UserRoleEntry[];
  isLoadingAudit: boolean;
  onRefreshAudit: () => void;
  onUpdateUserRole: (userId: string, email: string, role: UserRole) => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  caja: 'Caja',
  taller: 'Taller',
};

function parseNoteDate(note: DeliveryNote): Date | null {
  if (note.entryDate) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(note.entryDate);
    if (m) {
      return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }
  }
  const d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(note.date || '');
  if (d) {
    return new Date(Number(d[3]), Number(d[2]) - 1, Number(d[1]));
  }
  return null;
}

function daysBetween(from: Date, to: Date): number {
  const msPerDay = 86_400_000;
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / msPerDay));
}

function formatAuditTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReportsDrawer({
  isOpen,
  onClose,
  dispatches,
  orders,
  inventory,
  clients,
  cashClosures,
  userRole,
  phase2Ready,
  isSupabaseMode,
  auditLogs,
  userRoles,
  isLoadingAudit,
  onRefreshAudit,
  onUpdateUserRole,
}: ReportsDrawerProps) {
  const [tab, setTab] = useState<'rentabilidad' | 'tecnicos' | 'cartera' | 'auditoria'>(
    'rentabilidad'
  );

  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (isOpen && tab === 'auditoria' && isAdmin && isSupabaseMode && phase2Ready) {
      onRefreshAudit();
    }
  }, [isOpen, tab, isAdmin, isSupabaseMode, phase2Ready, onRefreshAudit]);

  const inventoryById = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const item of inventory) {
      map.set(item.id, item);
    }
    return map;
  }, [inventory]);

  const profitabilityRows = useMemo(() => {
    return dispatches.map((note) => {
      const partCostUsd = note.items.reduce((sum, it) => {
        if (it.type === 'part' && it.inventoryId) {
          const inv = inventoryById.get(it.inventoryId);
          return sum + Number(inv?.costUsd || 0) * Number(it.qty || 0);
        }
        return sum;
      }, 0);
      const revenueUsd = Number(note.totalUsd || 0);
      const profitUsd = revenueUsd - partCostUsd;
      const marginPct = revenueUsd > 0 ? (profitUsd / revenueUsd) * 100 : 0;
      return {
        note,
        revenueUsd,
        partCostUsd,
        profitUsd,
        marginPct,
      };
    });
  }, [dispatches, inventoryById]);

  const profitTotals = useMemo(() => {
    const revenue = profitabilityRows.reduce((s, r) => s + r.revenueUsd, 0);
    const cost = profitabilityRows.reduce((s, r) => s + r.partCostUsd, 0);
    const profit = revenue - cost;
    const marginPct = revenue > 0 ? (profit / revenue) * 100 : 0;
    const closedCashUsd = cashClosures.reduce((s, c) => s + Number(c.netUsd || 0), 0);
    return { revenue, cost, profit, marginPct, closedCashUsd };
  }, [profitabilityRows, cashClosures]);

  const technicianRows = useMemo(() => {
    const stats = new Map<
      string,
      {
        name: string;
        dispatchedCount: number;
        activeCount: number;
        revenueUsd: number;
        profitUsd: number;
      }
    >();

    for (const row of profitabilityRows) {
      const name = (row.note.technician || 'Sin asignar').trim();
      if (name === 'Mostrador / Almacén') continue;
      const curr = stats.get(name) || {
        name,
        dispatchedCount: 0,
        activeCount: 0,
        revenueUsd: 0,
        profitUsd: 0,
      };
      curr.dispatchedCount += 1;
      curr.revenueUsd += row.revenueUsd;
      curr.profitUsd += row.profitUsd;
      stats.set(name, curr);
    }

    for (const ord of orders) {
      const name = (ord.technician || 'Sin asignar').trim();
      const curr = stats.get(name) || {
        name,
        dispatchedCount: 0,
        activeCount: 0,
        revenueUsd: 0,
        profitUsd: 0,
      };
      curr.activeCount += 1;
      stats.set(name, curr);
    }

    return Array.from(stats.values()).sort((a, b) => b.revenueUsd - a.revenueUsd);
  }, [profitabilityRows, orders]);

  const agingData = useMemo(() => {
    const today = new Date();
    const debtors = clients
      .filter((c) => Number(c.balanceUsd || 0) > 0.009)
      .map((client) => {
        const creditNotes = dispatches
          .filter((d) => d.clientId === client.id && d.paymentMethod === 'Crédito')
          .map((d) => parseNoteDate(d))
          .filter((d): d is Date => d !== null)
          .sort((a, b) => a.getTime() - b.getTime());

        const oldest = creditNotes[0] || null;
        const days = oldest ? daysBetween(oldest, today) : 0;
        const bucket: '0-15' | '16-30' | '31-60' | '+60' =
          days <= 15 ? '0-15' : days <= 30 ? '16-30' : days <= 60 ? '31-60' : '+60';

        return {
          client,
          balanceUsd: Number(client.balanceUsd || 0),
          days,
          bucket,
          oldestDateLabel: oldest
            ? oldest.toLocaleDateString('es-VE', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })
            : 'Saldo manual',
        };
      })
      .sort((a, b) => b.days - a.days || b.balanceUsd - a.balanceUsd);

    const buckets = {
      '0-15': 0,
      '16-30': 0,
      '31-60': 0,
      '+60': 0,
    };
    for (const d of debtors) {
      buckets[d.bucket] += d.balanceUsd;
    }

    const total = debtors.reduce((s, d) => s + d.balanceUsd, 0);
    return { debtors, buckets, total };
  }, [clients, dispatches]);

  const handleExportProfitCsv = () => {
    downloadCsv(
      `rentabilidad_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Nota', 'Fecha', 'Cliente', 'Técnico', 'Método', 'Ingreso USD', 'Costo Rep. USD', 'Utilidad Est. USD', 'Margen %'],
      profitabilityRows.map((r) => [
        r.note.id,
        r.note.date,
        r.note.clientName,
        r.note.technician,
        r.note.paymentMethod,
        r.revenueUsd.toFixed(2),
        r.partCostUsd.toFixed(2),
        r.profitUsd.toFixed(2),
        r.marginPct.toFixed(1),
      ])
    );
  };

  const handleExportAgingCsv = () => {
    downloadCsv(
      `cartera_antiguedad_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Cliente', 'RIF', 'Teléfono', 'Saldo USD', 'Días antigüedad', 'Tramo', 'Fecha ref.'],
      agingData.debtors.map((d) => [
        d.client.name,
        d.client.rif,
        d.client.phone,
        d.balanceUsd.toFixed(2),
        d.days,
        d.bucket,
        d.oldestDateLabel,
      ])
    );
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Reportes gerenciales y auditoría"
      subtitle="Rentabilidad, técnicos, antigüedad de cartera y control de equipo"
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-xl">
          {[
            { id: 'rentabilidad' as const, label: 'Margen', icon: TrendingUp },
            { id: 'tecnicos' as const, label: 'Técnicos', icon: Wrench },
            { id: 'cartera' as const, label: 'Cartera', icon: Clock },
            { id: 'auditoria' as const, label: 'Auditoría', icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  tab === t.id
                    ? 'bg-zinc-900 text-amber-400 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* RENTABILIDAD TAB */}
        {tab === 'rentabilidad' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs text-zinc-400 flex items-center gap-1">
                    <BarChart3 className="w-3.5 h-3.5 text-amber-400" /> Utilidad bruta estimada
                  </span>
                  <div className="text-2xl font-black font-mono text-emerald-400 mt-0.5 tabular-nums">
                    {formatUsd(profitTotals.profit)}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                    Margen promedio: {profitTotals.marginPct.toFixed(1)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleExportProfitCsv}
                  disabled={profitabilityRows.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs">
                <div>
                  <span className="text-zinc-400 block text-[10px]">Facturado</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatUsd(profitTotals.revenue)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[10px]">Costo rep.</span>
                  <span className="font-mono font-bold text-red-400 tabular-nums">
                    {formatUsd(profitTotals.cost)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[10px]">Cierres netos</span>
                  <span className="font-mono font-bold text-amber-400 tabular-nums">
                    {formatUsd(profitTotals.closedCashUsd)}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Calculado usando el costo unitario actual de cada repuesto registrado en Almacén. La mano de obra se refleja como margen bruto.
            </p>

            {profitabilityRows.length === 0 ? (
              <div className="text-center py-8 text-xs text-zinc-500">
                Aún no hay notas de entrega despachadas para analizar rentabilidad.
              </div>
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {profitabilityRows.map((r) => (
                  <div
                    key={r.note.id}
                    className="p-3 rounded-xl border border-zinc-200 bg-white space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {r.note.id} · {r.note.clientName}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          {r.note.date} · {r.note.technician}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-mono font-black shrink-0 tabular-nums ${
                          r.profitUsd >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {formatUsd(r.profitUsd)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 border-t border-zinc-100 pt-1">
                      <span>Ingreso: {formatUsd(r.revenueUsd)}</span>
                      <span>Costo: {formatUsd(r.partCostUsd)}</span>
                      <span className="font-bold text-zinc-700">
                        {r.marginPct.toFixed(0)}% margen
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TÉCNICOS TAB */}
        {tab === 'tecnicos' && (
          <div className="space-y-3">
            <div className="text-xs text-zinc-500">
              Rendimiento acumulado por técnico según órdenes activas y notas de entrega despachadas.
            </div>
            {technicianRows.length === 0 ? (
              <div className="text-center py-8 text-xs text-zinc-500">
                No hay actividad de técnicos registrada todavía.
              </div>
            ) : (
              technicianRows.map((t) => {
                const maxRev = Math.max(...technicianRows.map((x) => x.revenueUsd), 1);
                const pct = Math.min(100, (t.revenueUsd / maxRev) * 100);
                return (
                  <div
                    key={t.name}
                    className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-zinc-900">{t.name}</div>
                        <div className="text-[11px] text-zinc-500">
                          {t.dispatchedCount} despachada(s) · {t.activeCount} en taller
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-sm font-black text-zinc-900 tabular-nums">
                          {formatUsd(t.revenueUsd)}
                        </div>
                        <div className="font-mono text-[10px] text-emerald-700 tabular-nums">
                          Margen est. {formatUsd(t.profitUsd)}
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* CARTERA TAB */}
        {tab === 'cartera' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs text-zinc-400">Cuentas por cobrar totales</span>
                  <div className="text-2xl font-black font-mono text-amber-400 tabular-nums">
                    {formatUsd(agingData.total)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleExportAgingCsv}
                  disabled={agingData.debtors.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
                {(
                  [
                    { key: '0-15', label: '0–15 d', cls: 'text-emerald-400' },
                    { key: '16-30', label: '16–30 d', cls: 'text-amber-300' },
                    { key: '31-60', label: '31–60 d', cls: 'text-orange-400' },
                    { key: '+60', label: '+60 d', cls: 'text-red-400' },
                  ] as const
                ).map((b) => (
                  <div key={b.key} className="bg-white/5 rounded-lg p-2 text-center">
                    <div className="text-[10px] text-zinc-400 font-mono">{b.label}</div>
                    <div className={`text-[11px] font-mono font-bold tabular-nums ${b.cls}`}>
                      {formatUsd(agingData.buckets[b.key])}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {agingData.debtors.length === 0 ? (
              <div className="text-center py-8 text-xs text-zinc-500">
                Excelente: no hay clientes con saldo pendiente.
              </div>
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {agingData.debtors.map((d) => {
                  const badgeCls =
                    d.bucket === '+60'
                      ? 'bg-red-100 text-red-700'
                      : d.bucket === '31-60'
                      ? 'bg-orange-100 text-orange-700'
                      : d.bucket === '16-30'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-700';
                  return (
                    <div
                      key={d.client.id}
                      className="p-3 rounded-xl border border-zinc-200 bg-white flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {d.client.name}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          Desde: {d.oldestDateLabel} · {d.days} día(s)
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-black text-zinc-900 tabular-nums">
                          {formatUsd(d.balanceUsd)}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-1.5 py-0.5 rounded font-mono text-[9px] font-bold ${badgeCls}`}
                        >
                          {d.bucket} d
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* AUDITORÍA & ROLES TAB */}
        {tab === 'auditoria' && (
          <div className="space-y-4">
            {!isSupabaseMode ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  Conecta Supabase para activar roles por usuario (Admin / Caja / Taller), bitácora de auditoría inmutable y fotos en la nube.
                </div>
              </div>
            ) : !phase2Ready ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  Falta ejecutar <span className="font-mono font-bold">supabase/migrations/20261228_phase2_roles_storage_audit.sql</span> en Supabase SQL Editor para habilitar roles, auditoría, Storage y sincronización en vivo.
                </div>
              </div>
            ) : !isAdmin ? (
              <div className="p-3.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-600">
                Tu rol actual es <strong>{ROLE_LABELS[userRole]}</strong>. Solo un administrador puede consultar la auditoría y cambiar roles del equipo.
              </div>
            ) : (
              <>
                {/* Team Roles */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> Equipo y roles ({userRoles.length})
                    </h4>
                    <button
                      type="button"
                      onClick={onRefreshAudit}
                      disabled={isLoadingAudit}
                      className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-900 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingAudit ? 'animate-spin' : ''}`} />
                      Actualizar
                    </button>
                  </div>
                  {userRoles.length === 0 ? (
                    <div className="text-xs text-zinc-500 p-3 border border-dashed border-zinc-200 rounded-xl text-center">
                      No se encontraron usuarios en <span className="font-mono">user_roles</span>.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {userRoles.map((entry) => (
                        <div
                          key={entry.userId}
                          className="p-2.5 rounded-xl border border-zinc-200 bg-white flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-zinc-900 truncate">
                              {entry.email || entry.userId.slice(0, 8)}
                            </div>
                          </div>
                          <select
                            value={entry.role}
                            onChange={(e) =>
                              onUpdateUserRole(
                                entry.userId,
                                entry.email,
                                e.target.value as UserRole
                              )
                            }
                            className={`${SELECT_CLS} !w-28 !py-1 !text-xs`}
                          >
                            <option value="admin">Admin</option>
                            <option value="caja">Caja</option>
                            <option value="taller">Taller</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Immutable Audit Log */}
                <div className="space-y-2 pt-2 border-t border-zinc-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Bitácora inmutable ({auditLogs.length})
                  </h4>
                  {auditLogs.length === 0 ? (
                    <div className="text-xs text-zinc-500 p-4 border border-dashed border-zinc-200 rounded-xl text-center">
                      Sin eventos registrados aún. Las eliminaciones, cambios de rol, cierres de caja y respaldos aparecerán aquí.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
                      {auditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs space-y-0.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-zinc-900">{log.action}</span>
                            <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                              {formatAuditTime(log.createdAt)}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-500">
                            {log.actorEmail || 'sistema'} ({log.actorRole || 'n/a'}) · {log.entityType}
                            {log.entityId ? ` ${log.entityId}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
