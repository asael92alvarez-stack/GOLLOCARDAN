import { useMemo, useState } from 'react';
import {
  CreditCard,
  History,
  MessageCircle,
  Pencil,
  Search,
  Tractor,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { INPUT_CLS } from '../../data/initialData';
import type { Client, WorkshopConfig } from '../../types';
import {
  buildDebtReminderWhatsAppText,
  buildWhatsAppHref,
  formatBs,
  formatUsd,
} from '../../utils/format';

interface ClientsViewProps {
  clients: Client[];
  config: WorkshopConfig;
  exchangeRate: number;
  onNewClient: () => void;
  onEditClient: (client: Client) => void;
  onDeleteClient: (client: Client) => void;
  onRegisterPayment: (client: Client) => void;
  onViewHistory: (client: Client) => void;
  onCopyText: (text: string, label: string) => void;
}

export function ClientsView({
  clients,
  config,
  exchangeRate,
  onNewClient,
  onEditClient,
  onDeleteClient,
  onRegisterPayment,
  onViewHistory,
  onCopyText,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [onlyDebtors, setOnlyDebtors] = useState(false);

  const debtorsCount = useMemo(
    () => clients.filter((c) => c.balanceUsd > 0).length,
    [clients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      const matchDebt = !onlyDebtors || c.balanceUsd > 0;
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.rif.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.equipmentHistory.some((eq) => eq.toLowerCase().includes(q));
      return matchDebt && matchQuery;
    });
  }, [clients, onlyDebtors, search]);

  return (
    <div className="space-y-5">
      <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
            Directorio y Cuentas
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
            Clientes y Flota Agrícola
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Busca por finca, RIF o maquinaria (ej. &quot;John Deere&quot;, &quot;Rastra&quot;) y gestiona saldos.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewClient}
          className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo Cliente / Finca
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, RIF o maquinaria/implemento..."
            className={`${INPUT_CLS} pl-10`}
          />
        </div>
        <div className="inline-flex bg-zinc-200/80 p-1 rounded-xl border border-zinc-300/70 self-start">
          <button
            type="button"
            onClick={() => setOnlyDebtors(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer whitespace-nowrap ${
              !onlyDebtors
                ? 'bg-zinc-900 text-amber-400 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Todos ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyDebtors(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer whitespace-nowrap ${
              onlyDebtors
                ? 'bg-zinc-900 text-amber-400 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Con Saldo ({debtorsCount})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="premium-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#0e1117] to-[#171c26] text-zinc-200 font-mono text-[10px] uppercase tracking-[0.14em]">
                  <th className="px-4 py-3 font-bold">Nombre / Finca</th>
                  <th className="px-4 py-3 font-bold">RIF / Cédula</th>
                  <th className="px-4 py-3 font-bold">Teléfono</th>
                  <th className="px-4 py-3 font-bold">Maquinaria / Equipos</th>
                  <th className="px-4 py-3 font-bold text-right">Saldo USD</th>
                  <th className="px-4 py-3 font-bold text-center">Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center">
                    <Users className="w-8 h-8 mx-auto text-zinc-300 mb-2" />
                    <p className="font-bold text-zinc-800 uppercase text-xs tracking-wide">
                      Tabla de clientes lista para cargar datos
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 mb-4">
                      {search || onlyDebtors
                        ? 'Ningún registro coincide con el filtro actual.'
                        : 'Agrega tu primer cliente, finca o productor para comenzar.'}
                    </p>
                    {!search && !onlyDebtors && (
                      <button
                        type="button"
                        onClick={onNewClient}
                        className="btn-steel-sheen btn-machined-gold px-4 py-2 rounded-xl font-extrabold uppercase text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Registrar primer cliente
                      </button>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((client) => {
            const reminderText = buildDebtReminderWhatsAppText(client, config, exchangeRate);
            const reminderHref = buildWhatsAppHref(client.phone, reminderText);
            return (
              <div
                key={client.id}
                className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-base text-zinc-900">{client.name}</h3>
                      <p className="font-mono text-xs text-zinc-500 mt-0.5">
                        TEL: {client.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-200 px-2.5 py-1 rounded-lg">
                        {client.rif}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                        Maquinaria / Implementos Atendidos
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewHistory(client)}
                          className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 cursor-pointer"
                          title="Ver historial completo"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClient(client)}
                          className="p-1.5 rounded-lg bg-zinc-100 hover:bg-amber-100 text-zinc-600 hover:text-amber-700 cursor-pointer"
                          title="Editar cliente"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClient(client)}
                          className="p-1.5 rounded-lg bg-zinc-100 hover:bg-red-100 text-zinc-500 hover:text-red-600 cursor-pointer"
                          title="Eliminar cliente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {client.equipmentHistory.length === 0 ? (
                        <span className="text-xs text-zinc-400">Sin equipos registrados aún</span>
                      ) : (
                        client.equipmentHistory.map((eq, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 rounded-lg"
                          >
                            <Tractor className="w-3.5 h-3.5 text-amber-600" />
                            {eq}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-zinc-100 pt-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-400 block">
                      Saldo Pendiente
                    </span>
                    <span
                      className={`font-mono text-xl font-black tabular-nums ${
                        client.balanceUsd > 0 ? 'text-orange-600' : 'text-emerald-600'
                      }`}
                    >
                      {formatUsd(client.balanceUsd)}
                    </span>
                    <span className="font-mono text-xs text-zinc-500 block tabular-nums">
                      {formatBs(client.balanceUsd, exchangeRate)}
                    </span>
                  </div>

                  {client.balanceUsd > 0 ? (
                    <div className="flex items-center gap-2">
                      <a
                        href={reminderHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!client.phone || client.phone === 'Sin teléfono') {
                            e.preventDefault();
                            onCopyText(reminderText, 'Recordatorio copiado');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-zinc-200 hover:border-emerald-300 text-emerald-600 transition-colors inline-flex items-center"
                        title="Enviar recordatorio por WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onRegisterPayment(client)}
                        className="btn-machined-gold px-3.5 py-2 rounded-xl font-extrabold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        Registrar Abono
                      </button>
                    </div>
                  ) : (
                    <span className="font-mono text-xs font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                      Solvente
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
