import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function MovimientosPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: movements } = await supabase
    .from("inventory_movements")
    .select("*, products(name)")
    .eq("tenant_id", tu.tenant_id)
    .order("created_at", { ascending: false })
    .limit(100);

  const TYPE_LABELS: Record<string, string> = { purchase: "Compra", consumption: "Consumo", adjustment: "Ajuste", loss: "Pérdida" };
  const TYPE_COLORS: Record<string, string> = { purchase: "text-green-600", consumption: "text-blue-600", adjustment: "text-yellow-600", loss: "text-red-600" };

  return (
    <ModuleGuard moduleKey="inventario">
      <div className="p-8">
        <Link href={`/t/${params.slug}/inventario`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft className="w-4 h-4" /> Volver al inventario
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Movimientos de inventario</h1>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Fecha</th>
                <th className="px-6 py-3 text-left">Producto</th>
                <th className="px-6 py-3 text-left">Tipo</th>
                <th className="px-6 py-3 text-right">Cantidad</th>
                <th className="px-6 py-3 text-left">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {movements?.map((m) => {
                const product = m.products as unknown as { name: string } | null;
                return (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-400">{new Date(m.created_at).toLocaleDateString("es-PY")}</td>
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{product?.name ?? "-"}</td>
                    <td className={`px-6 py-3 text-sm font-medium ${TYPE_COLORS[m.type] ?? ""}`}>{TYPE_LABELS[m.type] ?? m.type}</td>
                    <td className={`px-6 py-3 text-sm font-semibold text-right ${m.quantity > 0 ? "text-green-600" : "text-red-600"}`}>
                      {m.quantity > 0 ? "+" : ""}{m.quantity}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-400">{m.notes ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
