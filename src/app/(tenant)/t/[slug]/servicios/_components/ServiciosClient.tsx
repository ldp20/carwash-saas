"use client";

import { useState } from "react";
import { Plus, X, Loader2, Pencil } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { createCombo } from "@/actions/servicios";

type ServicePrice = { vehicle_type_id: string; price: number; vehicle_types: { name: string } | null };
type Service = {
  id: string; name: string; duration_min: number | null; is_active: boolean;
  service_prices: ServicePrice[];
};
type Combo = { id: string; name: string; price: number };

interface Props {
  tenantId: string;
  slug: string;
  services: Service[];
  combos: Combo[];
}

const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

export default function ServiciosClient({ tenantId, slug, services, combos }: Props) {
  const [showComboModal, setShowComboModal] = useState(false);
  const [saving, setSaving]         = useState(false);
  const [comboName, setComboName]   = useState("");
  const [comboPrice, setComboPrice] = useState("");
  const [selectedSvcs, setSelectedSvcs] = useState<string[]>([]);

  function resetComboForm() { setComboName(""); setComboPrice(""); setSelectedSvcs([]); }

  function toggleService(id: string) {
    setSelectedSvcs((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
  }

  async function handleCreateCombo(e: React.FormEvent) {
    e.preventDefault();
    if (!comboName.trim() || !comboPrice) return;
    setSaving(true);
    const result = await createCombo(tenantId, slug, {
      name: comboName.trim(), price: parseFloat(comboPrice), serviceIds: selectedSvcs,
    });
    setSaving(false);
    if (result.error) { toast.error(result.error); return; }
    toast.success("Combo creado");
    setShowComboModal(false);
    resetComboForm();
  }

  return (
    <>
      {/* Servicios */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Servicios</h1>
        <Link href={`/t/${slug}/servicios/new`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
          <Plus className="w-4 h-4" /> Nuevo servicio
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-900">
          Servicios ({services.length})
        </div>
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr className="text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-6 py-3 text-left">Nombre</th>
              <th className="px-6 py-3 text-left">Duración</th>
              <th className="px-6 py-3 text-left">Precios por vehículo</th>
              <th className="px-6 py-3 text-left">Estado</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-6 py-3 text-sm font-medium text-gray-900">{s.name}</td>
                <td className="px-6 py-3 text-sm text-gray-500">
                  {s.duration_min ? `${s.duration_min} min` : "-"}
                </td>
                <td className="px-6 py-3">
                  {s.service_prices.length === 0 ? (
                    <span className="text-xs text-red-400">Sin precios</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {s.service_prices.map((sp) => (
                        <span key={sp.vehicle_type_id} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {sp.vehicle_types?.name ?? "?"}: {fmt(sp.price)}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-6 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${s.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {s.is_active ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <Link
                    href={`/t/${slug}/servicios/${s.id}/edit`}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </Link>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No hay servicios aún.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Combos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <span className="font-semibold text-gray-900">Combos ({combos.length})</span>
          <button
            onClick={() => setShowComboModal(true)}
            className="flex items-center gap-1.5 text-sm text-primary border border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo combo
          </button>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr className="text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-6 py-3 text-left">Nombre</th>
              <th className="px-6 py-3 text-right">Precio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {combos.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.name}</td>
                <td className="px-6 py-3 text-sm font-semibold text-primary text-right">{fmt(c.price)}</td>
              </tr>
            ))}
            {combos.length === 0 && (
              <tr><td colSpan={2} className="px-6 py-8 text-center text-gray-400 text-sm">No hay combos aún.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal nuevo combo */}
      {showComboModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Nuevo combo</h2>
              <button onClick={() => { setShowComboModal(false); resetComboForm(); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCombo} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del combo *</label>
                <input value={comboName} onChange={(e) => setComboName(e.target.value)} required placeholder="Ej: Lavado completo + encerado"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Precio (Gs.) *</label>
                <input type="number" value={comboPrice} onChange={(e) => setComboPrice(e.target.value)} required min="0" placeholder="0"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              {services.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Servicios incluidos <span className="text-gray-400 font-normal">(opcional)</span></label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-100 rounded-lg p-3">
                    {services.filter((s) => s.is_active).map((s) => (
                      <label key={s.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 rounded px-1">
                        <input type="checkbox" checked={selectedSvcs.includes(s.id)} onChange={() => toggleService(s.id)} className="rounded border-gray-300 text-primary" />
                        <span className="text-sm text-gray-700">{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowComboModal(false); resetComboForm(); }} className="flex-1 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? "Guardando..." : "Crear combo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
