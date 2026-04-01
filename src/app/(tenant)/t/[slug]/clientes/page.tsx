import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Plus, Car } from "lucide-react";

export default async function ClientesPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .eq("tenant_id", tu.tenant_id)
    .order("created_at", { ascending: false });

  return (
    <ModuleGuard moduleKey="clientes">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <Link href={`/t/${params.slug}/clientes/nuevo`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
            <Plus className="w-4 h-4" /> Nuevo cliente
          </Link>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Nombre</th>
                <th className="px-6 py-3 text-left">Teléfono</th>
                <th className="px-6 py-3 text-left">Email</th>
                <th className="px-6 py-3 text-right">Puntos</th>
                <th className="px-6 py-3 text-left">Alta</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {customers?.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.full_name}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{c.phone ?? "-"}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{c.email ?? "-"}</td>
                  <td className="px-6 py-3 text-sm font-semibold text-primary text-right">{c.loyalty_points}</td>
                  <td className="px-6 py-3 text-sm text-gray-400">{new Date(c.created_at).toLocaleDateString("es-PY")}</td>
                  <td className="px-6 py-3">
                    <Link href={`/t/${params.slug}/clientes/${c.id}`} className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary transition-colors">
                      <Car className="w-3.5 h-3.5" /> Ver
                    </Link>
                  </td>
                </tr>
              ))}
              {(!customers || customers.length === 0) && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No hay clientes aún.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
