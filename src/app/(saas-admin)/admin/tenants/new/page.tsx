"use client";

import { useState } from "react";
import { createTenant } from "@/actions/tenants";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const PLANS = [
  { id: "11111111-0000-0000-0000-000000000001", label: "Básico", price: "$15.000/mes" },
  { id: "11111111-0000-0000-0000-000000000002", label: "Pro", price: "$35.000/mes" },
  { id: "11111111-0000-0000-0000-000000000003", label: "Enterprise", price: "$75.000/mes" },
];

export default function NewTenantPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await createTenant(formData);

    if (result.error) {
      toast.error(result.error);
      setLoading(false);
      return;
    }

    toast.success("Cliente creado exitosamente");
    router.push("/admin/tenants");
  }

  return (
    <div className="p-8 max-w-2xl">
      <Link href="/admin/tenants" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Volver a clientes
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nuevo cliente</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Business info */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Datos del negocio</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del negocio *</label>
              <input name="name" required className="input-field" placeholder="Ej: Lavado Express" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email de contacto *</label>
              <input name="email" type="email" required className="input-field" placeholder="negocio@email.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input name="phone" className="input-field" placeholder="+54 11 ..." />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Plan *</label>
            <div className="grid grid-cols-3 gap-3">
              {PLANS.map((plan) => (
                <label key={plan.id} className="relative cursor-pointer">
                  <input type="radio" name="plan_id" value={plan.id} required className="peer sr-only" />
                  <div className="border-2 border-gray-200 rounded-lg p-3 text-center peer-checked:border-primary peer-checked:bg-primary/5 transition-colors">
                    <p className="font-medium text-sm text-gray-900">{plan.label}</p>
                    <p className="text-xs text-gray-400 mt-1">{plan.price}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Owner info */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Cuenta del propietario</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
              <input name="owner_name" required className="input-field" placeholder="Juan Pérez" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña inicial *</label>
              <input name="owner_password" type="password" required minLength={8} className="input-field" placeholder="Mínimo 8 caracteres" />
              <p className="text-xs text-gray-400 mt-1">El propietario usará el email del negocio para ingresar.</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link href="/admin/tenants" className="btn-secondary flex-1 text-center">
            Cancelar
          </Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? "Creando..." : "Crear cliente"}
          </button>
        </div>
      </form>
    </div>
  );
}
