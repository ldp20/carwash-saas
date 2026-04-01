"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTenant } from "@/context/TenantContext";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft, Car, Plus, Trash2, Loader2 } from "lucide-react";
import ModuleGuard from "@/components/layout/ModuleGuard";

type VehicleType = { id: string; name: string };
type Vehicle = {
  id: string; license_plate: string; brand: string | null; model: string | null;
  color: string | null; year: number | null; vehicle_type_id: string | null;
  vehicle_types: { name: string } | null;
};
type Customer = {
  id: string; full_name: string; phone: string | null; email: string | null;
  loyalty_points: number; notes: string | null; created_at: string;
};

function CustomerDetailContent({ customerId, slug }: { customerId: string; slug: string }) {
  const { tenant } = useTenant();
  const supabase = createClient();
  const [customer, setCustomer]       = useState<Customer | null>(null);
  const [vehicles, setVehicles]       = useState<Vehicle[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [showForm, setShowForm]       = useState(false);
  const [saving, setSaving]           = useState(false);
  const [deletingId, setDeletingId]   = useState<string | null>(null);
  const [form, setForm] = useState({
    license_plate: "", brand: "", model: "", color: "", year: "", vehicle_type_id: "",
  });

  useEffect(() => {
    loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    const [custRes, vehRes, vtRes] = await Promise.all([
      supabase.from("customers").select("*").eq("id", customerId).single(),
      supabase.from("customer_vehicles")
        .select("*, vehicle_types(name)")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false }),
      supabase.from("vehicle_types").select("id, name").eq("tenant_id", tenant.id).order("sort_order"),
    ]);
    setCustomer(custRes.data);
    setVehicles((vehRes.data as unknown as Vehicle[]) ?? []);
    setVehicleTypes(vtRes.data ?? []);
  }

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!form.license_plate.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("customer_vehicles").insert({
      tenant_id:       tenant.id,
      customer_id:     customerId,
      license_plate:   form.license_plate.trim().toUpperCase(),
      brand:           form.brand || null,
      model:           form.model || null,
      color:           form.color || null,
      year:            form.year ? parseInt(form.year) : null,
      vehicle_type_id: form.vehicle_type_id || null,
    });
    setSaving(false);
    if (error) { toast.error("Error al guardar"); return; }
    toast.success("Vehículo registrado");
    setShowForm(false);
    setForm({ license_plate: "", brand: "", model: "", color: "", year: "", vehicle_type_id: "" });
    loadData();
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    await supabase.from("customer_vehicles").delete().eq("id", id);
    setDeletingId(null);
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    toast.success("Eliminado");
  }

  if (!customer) return <div className="p-8 text-gray-400">Cargando...</div>;

  return (
    <div className="p-8 max-w-2xl">
      <Link href={`/t/${slug}/clientes`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver a clientes
      </Link>

      {/* Info del cliente */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
        <h1 className="text-xl font-bold text-gray-900 mb-1">{customer.full_name}</h1>
        <div className="grid grid-cols-3 gap-4 text-sm mt-4">
          <div>
            <p className="text-xs text-gray-400">Teléfono</p>
            <p className="font-medium text-gray-800">{customer.phone ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Email</p>
            <p className="font-medium text-gray-800">{customer.email ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Puntos</p>
            <p className="font-bold text-primary">{customer.loyalty_points}</p>
          </div>
        </div>
        {customer.notes && (
          <p className="text-sm text-gray-500 mt-3 border-t border-gray-100 pt-3">{customer.notes}</p>
        )}
      </div>

      {/* Vehículos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Vehículos registrados</h2>
          </div>
          <button
            onClick={() => setShowForm((p) => !p)}
            className="flex items-center gap-1.5 text-sm text-primary border border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleAddVehicle} className="p-5 border-b border-gray-100 bg-gray-50 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Patente *</label>
                <input
                  value={form.license_plate}
                  onChange={(e) => setForm((p) => ({ ...p, license_plate: e.target.value }))}
                  required placeholder="ABC 123"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
                <select
                  value={form.vehicle_type_id}
                  onChange={(e) => setForm((p) => ({ ...p, vehicle_type_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">— Sin tipo —</option>
                  {vehicleTypes.map((vt) => <option key={vt.id} value={vt.id}>{vt.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Marca</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  placeholder="Toyota, Honda..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Modelo</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                  placeholder="Corolla, Civic..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Color</label>
                <input
                  value={form.color}
                  onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
                  placeholder="Blanco, Negro..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Año</label>
                <input
                  type="number" value={form.year}
                  onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                  placeholder="2020" min="1990" max="2030"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-white">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {saving ? "Guardando..." : "Guardar vehículo"}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-gray-50">
          {vehicles.map((v) => (
            <div key={v.id} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Car className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{v.license_plate}</p>
                  <p className="text-xs text-gray-400">
                    {[v.brand, v.model, v.color, v.year].filter(Boolean).join(" · ") || "Sin detalles"}
                    {v.vehicle_types && <span className="ml-1 bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded text-xs">{v.vehicle_types.name}</span>}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(v.id)}
                disabled={deletingId === v.id}
                className="text-gray-300 hover:text-red-500 transition-colors"
              >
                {deletingId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </button>
            </div>
          ))}
          {vehicles.length === 0 && !showForm && (
            <div className="px-6 py-8 text-center text-gray-400 text-sm">
              No hay vehículos registrados para este cliente.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CustomerDetailPage({ params }: { params: { slug: string; customerId: string } }) {
  return (
    <ModuleGuard moduleKey="clientes">
      <CustomerDetailContent customerId={params.customerId} slug={params.slug} />
    </ModuleGuard>
  );
}
