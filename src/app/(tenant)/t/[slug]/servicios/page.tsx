import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function ServiciosPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("tenant_id", tu.tenant_id)
    .order("created_at", { ascending: false });

  const { data: combos } = await supabase
    .from("combos")
    .select("*")
    .eq("tenant_id", tu.tenant_id);

  return (
    <ModuleGuard moduleKey="servicios">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Servicios</h1>
          <Link href={`/t/${params.slug}/servicios/new`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
            <Plus className="w-4 h-4" /> Nuevo servicio
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-900">Servicios ({services?.length ?? 0})</div>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Nombre</th>
                <th className="px-6 py-3 text-left">Duración</th>
                <th className="px-6 py-3 text-left">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {services?.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{s.name}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{s.duration_min ? `${s.duration_min} min` : "-"}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${s.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {s.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                </tr>
              ))}
              {(!services || services.length === 0) && (
                <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400 text-sm">No hay servicios aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-900">Combos ({combos?.length ?? 0})</div>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Nombre</th>
                <th className="px-6 py-3 text-right">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {combos?.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.name}</td>
                  <td className="px-6 py-3 text-sm font-semibold text-primary text-right">Gs. {Math.round(c.price).toLocaleString("es-PY")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
