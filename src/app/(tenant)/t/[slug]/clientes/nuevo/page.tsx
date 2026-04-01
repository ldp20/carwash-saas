"use client";

import ModuleGuard from "@/components/layout/ModuleGuard";
import { useTenant } from "@/context/TenantContext";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

function NuevoClienteForm({ slug }: { slug: string }) {
  const { tenant } = useTenant();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("customers").insert({
      tenant_id: tenant.id,
      full_name: fd.get("full_name") as string,
      phone: (fd.get("phone") as string) || null,
      email: (fd.get("email") as string) || null,
      notes: (fd.get("notes") as string) || null,
    });
    if (error) { toast.error("Error al crear cliente"); setLoading(false); return; }
    toast.success("Cliente creado");
    router.refresh();
    router.push(`/t/${slug}/clientes`);
  }

  return (
    <div className="p-8 max-w-lg">
      <Link href={`/t/${slug}/clientes`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nuevo cliente</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
          <input name="full_name" required className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
            <input name="phone" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input name="email" type="email" className="input-field" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
          <textarea name="notes" className="input-field h-20 resize-none" />
        </div>
        <div className="flex gap-3 pt-2">
          <Link href={`/t/${slug}/clientes`} className="btn-secondary flex-1 text-center">Cancelar</Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? "Guardando..." : "Guardar"}</button>
        </div>
      </form>
    </div>
  );
}

export default function NuevoClientePage({ params }: { params: { slug: string } }) {
  return <ModuleGuard moduleKey="clientes"><NuevoClienteForm slug={params.slug} /></ModuleGuard>;
}
