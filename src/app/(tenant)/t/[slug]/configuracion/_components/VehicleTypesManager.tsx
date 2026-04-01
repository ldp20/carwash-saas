"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { createVehicleType, deleteVehicleType } from "@/actions/configuracion";

type VehicleType = { id: string; name: string; icon: string | null; sort_order: number };

const COMMON_ICONS = ["🚗", "🚙", "🚕", "🚐", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚛", "🚚", "🏍️", "🛵", "🚲", "🛺"];

export default function VehicleTypesManager({
  tenantId, slug, initialTypes,
}: {
  tenantId: string; slug: string; initialTypes: VehicleType[];
}) {
  const [types, setTypes] = useState(initialTypes);
  const [name, setName]   = useState("");
  const [icon, setIcon]   = useState("🚗");
  const [saving, setSaving]     = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const result = await createVehicleType(tenantId, slug, { name: name.trim(), icon });
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Tipo de vehículo agregado");
      setTypes((prev) => [...prev, { id: crypto.randomUUID(), name: name.trim(), icon, sort_order: prev.length + 1 }]);
      setName("");
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    const result = await deleteVehicleType(id, slug);
    setDeletingId(null);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Eliminado");
      setTypes((prev) => prev.filter((t) => t.id !== id));
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900">Tipos de vehículo</h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Se usan en la caja para filtrar los precios por tipo de vehículo.
        </p>
      </div>

      <div className="p-6 space-y-5">
        {/* Lista actual */}
        {types.length > 0 ? (
          <div className="space-y-2">
            {types.map((vt) => (
              <div key={vt.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2.5">
                <span className="text-sm font-medium text-gray-800">
                  {vt.icon} {vt.name}
                </span>
                <button
                  onClick={() => handleDelete(vt.id)}
                  disabled={deletingId === vt.id}
                  className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                >
                  {deletingId === vt.id
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">
            No hay tipos de vehículo. Agregá uno abajo.
          </p>
        )}

        {/* Formulario agregar */}
        <form onSubmit={handleAdd} className="border-t border-gray-100 pt-5 space-y-3">
          <p className="text-sm font-medium text-gray-700">Agregar nuevo tipo</p>
          {/* Selector de ícono */}
          <div>
            <p className="text-xs text-gray-500 mb-2">Ícono</p>
            <div className="flex flex-wrap gap-2">
              {COMMON_ICONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`w-9 h-9 text-lg rounded-lg border-2 transition-colors ${
                    icon === em ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Ej: Sedán, SUV, Moto..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Agregar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
