"use client";

import ModuleGuard from "@/components/layout/ModuleGuard";
import { useTenant } from "@/context/TenantContext";
import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";

type VehicleType = { id: string; name: string };
type ServicePrice = { vehicle_type_id: string; price: number };

function EditServiceForm({ slug, serviceId }: { slug: string; serviceId: string }) {
  const { tenant } = useTenant();
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [prices, setPrices]         = useState<Record<string, number>>({});
  const [name, setName]             = useState("");
  const [description, setDescription] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [isActive, setIsActive]     = useState(true);

  useEffect(() => {
    async function load() {
      const [svcRes, vtRes, spRes] = await Promise.all([
        supabase.from("services").select("*").eq("id", serviceId).single(),
        supabase.from("vehicle_types").select("id, name").eq("tenant_id", tenant.id).order("sort_order"),
        supabase.from("service_prices").select("vehicle_type_id, price").eq("service_id", serviceId),
      ]);

      if (svcRes.data) {
        setName(svcRes.data.name);
        setDescription(svcRes.data.description ?? "");
        setDurationMin(svcRes.data.duration_min?.toString() ?? "");
        setIsActive(svcRes.data.is_active);
      }

      const vts = vtRes.data ?? [];
      setVehicleTypes(vts);

      const existingPrices = Object.fromEntries(vts.map((vt) => [vt.id, 0]));
      for (const sp of (spRes.data as ServicePrice[]) ?? []) {
        existingPrices[sp.vehicle_type_id] = sp.price;
      }
      setPrices(existingPrices);
      setLoading(false);
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { error: svcError } = await supabase.from("services").update({
      name:         name.trim(),
      description:  description || null,
      duration_min: durationMin ? parseInt(durationMin) : null,
      is_active:    isActive,
    }).eq("id", serviceId);

    if (svcError) { toast.error("Error al guardar"); setSaving(false); return; }

    // Upsert prices
    await supabase.from("service_prices").delete().eq("service_id", serviceId);

    const priceEntries = vehicleTypes
      .filter((vt) => prices[vt.id] > 0)
      .map((vt) => ({
        service_id:      serviceId,
        tenant_id:       tenant.id,
        vehicle_type_id: vt.id,
        price:           prices[vt.id],
      }));

    if (priceEntries.length > 0) {
      await supabase.from("service_prices").insert(priceEntries);
    }

    toast.success("Servicio actualizado");
    router.push(`/t/${slug}/servicios`);
    router.refresh();
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-xl">
      <Link href={`/t/${slug}/servicios`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Editar servicio</h1>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="input-field"
              placeholder="Ej: Lavado exterior"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field h-20 resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duración (min)</label>
              <input
                type="number" min={1}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="input-field"
                placeholder="30"
              />
            </div>
            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-gray-300 text-primary"
                />
                <span className="text-sm font-medium text-gray-700">Activo</span>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <p className="font-medium text-gray-900 mb-3">Precios por tipo de vehículo</p>
          {vehicleTypes.length === 0 ? (
            <p className="text-sm text-gray-400">
              No hay tipos de vehículo. Crealos en{" "}
              <Link href={`/t/${slug}/configuracion`} className="text-primary hover:underline">Configuración</Link>.
            </p>
          ) : (
            <div className="space-y-3">
              {vehicleTypes.map((vt) => (
                <div key={vt.id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{vt.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Gs.</span>
                    <input
                      type="number" min={0}
                      value={prices[vt.id] ?? 0}
                      onChange={(e) => setPrices((p) => ({ ...p, [vt.id]: Number(e.target.value) }))}
                      className="w-32 px-2 py-1.5 border border-gray-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <Link href={`/t/${slug}/servicios`} className="btn-secondary flex-1 text-center">Cancelar</Link>
          <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function EditServicioPage({ params }: { params: { slug: string; serviceId: string } }) {
  return (
    <ModuleGuard moduleKey="servicios">
      <EditServiceForm slug={params.slug} serviceId={params.serviceId} />
    </ModuleGuard>
  );
}
