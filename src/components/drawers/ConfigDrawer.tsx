import { useEffect, useState } from 'react';
import { Download, HardHat, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { INPUT_CLS } from '../../data/initialData';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { WorkshopConfig } from '../../types';
import { Drawer } from '../ui/Drawer';

interface ConfigDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: WorkshopConfig;
  onSave: (next: WorkshopConfig) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export function ConfigDrawer({
  isOpen,
  onClose,
  config,
  onSave,
  onExportBackup,
  onImportBackup,
}: ConfigDrawerProps) {
  const [form, setForm] = useState<WorkshopConfig>(config);
  const [newTechName, setNewTechName] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(config);
      setNewPassword('');
    }
  }, [config, isOpen]);

  const handleAddTech = () => {
    const trimmed = newTechName.trim();
    if (!trimmed || form.technicians.includes(trimmed)) return;
    setForm((prev) => ({ ...prev, technicians: [...prev.technicians, trimmed] }));
    setNewTechName('');
  };

  const handleRemoveTech = (tech: string) => {
    setForm((prev) => ({
      ...prev,
      technicians: prev.technicians.filter((t) => t !== tech),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUser = form.adminUser.trim() || 'admin';
    const nextPass = newPassword.trim() ? newPassword.trim() : form.adminPass || '123456';
    const changedCredentials =
      cleanedUser.toLowerCase() !== 'admin' || nextPass !== '123456';

    onSave({
      ...form,
      name: form.name.trim() || 'Gollo Cardan',
      subtitle: form.subtitle.trim() || 'Soldadura Agrícola · Tornería · Repuestos',
      rif: form.rif.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      adminUser: cleanedUser,
      adminPass: nextPass,
      defaultCredentialsInUse: !changedCredentials,
    });
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Configuración y respaldo"
      subtitle="Datos fiscales, equipo técnico, acceso y copia de seguridad"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3">
            <h3 className="text-xs font-bold text-zinc-800">Identidad del taller</h3>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Nombre comercial</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={INPUT_CLS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Especialidad</label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">RIF</label>
                <input
                  type="text"
                  value={form.rif}
                  onChange={(e) => setForm({ ...form, rif: e.target.value })}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Teléfono</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Dirección</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3">
            <h3 className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
              <HardHat className="w-4 h-4 text-amber-600" />
              Técnicos (soldadores y torneros)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTechName}
                onChange={(e) => setNewTechName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTech();
                  }
                }}
                placeholder="Ej: Pedro Gómez (Tornero)"
                className={INPUT_CLS}
              />
              <button
                type="button"
                onClick={handleAddTech}
                className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs shrink-0 cursor-pointer whitespace-nowrap"
              >
                Añadir
              </button>
            </div>
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-lg overflow-hidden">
              {form.technicians.length === 0 ? (
                <p className="p-3 text-xs text-zinc-500 text-center">Sin técnicos registrados.</p>
              ) : (
                form.technicians.map((tech) => (
                  <div
                    key={tech}
                    className="flex items-center justify-between px-3 py-2 bg-zinc-50/70 text-xs font-medium text-zinc-800"
                  >
                    <span>{tech}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTech(tech)}
                      className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                      aria-label={`Quitar ${tech}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3">
              <h3 className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-zinc-600" />
                Credenciales de acceso local
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Usuario</label>
                  <input
                    type="text"
                    value={form.adminUser}
                    onChange={(e) => setForm({ ...form, adminUser: e.target.value })}
                    className={INPUT_CLS}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Nueva clave</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Dejar vacío para mantener"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            Guardar configuración
          </button>
        </form>

        {/* Backup / Restore section */}
        <div className="p-4 bg-white rounded-xl border border-zinc-200 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-zinc-800">Copia de seguridad local (JSON)</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Todos tus datos se guardan automáticamente en este navegador. Guarda un respaldo periódico para proteger tu historial.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              Exportar respaldo
            </button>
            <label className="py-2 px-3 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Restaurar archivo
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportBackup(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
