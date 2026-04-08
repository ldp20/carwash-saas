"use client";

import ModuleGuard from "@/components/layout/ModuleGuard";
import { useTenant } from "@/context/TenantContext";
import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

function NuevaCitaForm({ slug }: { slug: string }) {
  const { tenant } = useTenant();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers]     = useState<{ id: string; full_name: string }[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<{ id: string; name: string }[]>([]);
  const [branches, setBranches]       = useState<{ id: string; name: string }[]>([]);
  const [employees, setEmployees]     = useState<{ id: string; full_name: string }[]>([]);
  const supabase = createClient();

  useEffect(() => {
    Promise.all([
      supabase.from("customers").select("id, full_name").eq("tenant_id", tenant.id).order("full_name"),
      supabase.from("vehicle_types").select("id, name").eq("tenant_id", tenant.id).order("sort_order"),
      supabase.from("branches").select("id, name").eq("tenant_id", tenant.id).eq("is_active", true),
      supabase.from("employees").select("id, full_name").eq("tenant_id", tenant.id).eq("is_active", true).order("full_name"),
    ]).then(([c, vt, b, emp]) => {
      setCustomers(c.data ?? []);
      setVehicleTypes(vt.data ?? []);
      setBranches(b.data ?? []);
      setEmployees(emp.data ?? []);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("appointments").insert({
      tenant_id: tenant.id,
      branch_id: fd.get("branch_id") as string,
      customer_id: fd.get("customer_id") as string,
      vehicle_type_id: (fd.get("vehicle_type_id") as string) || null,
      license_plate:   (fd.get("license_plate") as string) || null,
      scheduled_at:    fd.get("scheduled_at") as string,
      employee_id:     (fd.get("employee_id") as string) || null,
      notes:           (fd.get("notes") as string) || null,
      status: "pending",
    });
    if (error) { toast.error("Error al crear la cita"); setLoading(false); return; }
    toast.success("Cita creada");
    router.push(`/t/${slug}/agenda`);
  }

  return (
    <div className="p-8 max-w-lg">
      <Link href={`/t/${slug}/agenda`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nueva cita</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
          <select name="customer_id" required className="input-field">
            <option value="">Seleccionar cliente...</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Sucursal *</label>
          <select name="branch_id" required className="input-field">
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de vehículo</label>
            <select name="vehicle_type_id" className="input-field">
              <option value="">Sin especificar</option>
              {vehicleTypes.map((vt) => <option key={vt.id} value={vt.id}>{vt.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Patente</label>
            <input name="license_plate" className="input-field uppercase" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fecha y hora *</label>
          <input name="scheduled_at" type="datetime-local" required className="input-field" />
        </div>
        {employees.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Empleado asignado</label>
            <select name="employee_id" className="input-field">
              <option value="">Sin asignar</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
          <textarea name="notes" className="input-field h-20 resize-none" />
        </div>
        <div className="flex gap-3 pt-2">
          <Link href={`/t/${slug}/agenda`} className="btn-secondary flex-1 text-center">Cancelar</Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? "Guardando..." : "Guardar"}</button>
        </div>
      </form>
    </div>
  );
}

export default function NuevaCitaPage({ params }: { params: { slug: string } }) {
  return <ModuleGuard moduleKey="agenda"><NuevaCitaForm slug={params.slug} /></ModuleGuard>;
}
