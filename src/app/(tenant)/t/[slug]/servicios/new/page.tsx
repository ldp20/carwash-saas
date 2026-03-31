"use client";

import ModuleGuard from "@/components/layout/ModuleGuard";
import { useTenant } from "@/context/TenantContext";
import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type VehicleType = { id: string; name: string };

function NewServiceForm({ slug }: { slug: string }) {
  const { tenant } = useTenant();
  const router = useRouter();
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.from("vehicle_types").select("id, name").eq("tenant_id", tenant.id).order("sort_order").then(({ data }) => {
      if (data) {
        setVehicleTypes(data);
        setPrices(Object.fromEntries(data.map((vt) => [vt.id, 0])));
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);

    const { data: service, error } = await supabase
      .from("services")
      .insert({
        tenant_id: tenant.id,
        name: fd.get("name") as string,
        description: (fd.get("description") as string) || null,
        duration_min: fd.get("duration_min") ? Number(fd.get("duration_min")) : null,
        is_active: true,
      })
      .select()
      .single();

    if (error || !service) {
      toast.error("Error al crear el servicio");
      setLoading(false);
      return;
    }

    // Save prices
    const priceEntries = vehicleTypes
      .filter((vt) => prices[vt.id] > 0)
      .map((vt) => ({
        service_id: service.id,
        tenant_id: tenant.id,
        vehicle_type_id: vt.id,
        price: prices[vt.id],
      }));

    if (priceEntries.length > 0) {
      await supabase.from("service_prices").insert(priceEntries);
    }

    toast.success("Servicio creado");
    router.push(`/t/${slug}/servicios`);
  }

  return (
    <div className="p-8 max-w-xl">
      <Link href={`/t/${slug}/servicios`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nuevo servicio</h1>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input name="name" required className="input-field" placeholder="Ej: Lavado exterior" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea name="description" className="input-field h-20 resize-none" placeholder="Opcional" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duración (minutos)</label>
            <input name="duration_min" type="number" min={1} className="input-field w-32" placeholder="30" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <p className="font-medium text-gray-900 mb-3">Precios por tipo de vehículo</p>
          <div className="space-y-3">
            {vehicleTypes.map((vt) => (
              <div key={vt.id} className="flex items-center justify-between">
                <span className="text-sm text-gray-700">{vt.name}</span>
                <div className="flex items-center gap-1">
                  <span className="text-sm text-gray-400">$</span>
                  <input
                    type="number"
                    min={0}
                    value={prices[vt.id] ?? 0}
                    onChange={(e) => setPrices((p) => ({ ...p, [vt.id]: Number(e.target.value) }))}
                    className="w-28 px-2 py-1 border border-gray-200 rounded text-sm text-right"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Link href={`/t/${slug}/servicios`} className="btn-secondary flex-1 text-center">Cancelar</Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? "Guardando..." : "Guardar"}</button>
        </div>
      </form>
    </div>
  );
}

export default function NewServicioPage({ params }: { params: { slug: string } }) {
  return (
    <ModuleGuard moduleKey="servicios">
      <NewServiceForm slug={params.slug} />
    </ModuleGuard>
  );
}
