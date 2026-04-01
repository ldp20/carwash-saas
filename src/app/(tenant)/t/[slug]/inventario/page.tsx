import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { AlertTriangle, ShoppingCart, Plus } from "lucide-react";

export default async function InventarioPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("tenant_id", tu.tenant_id)
    .order("name");

  const lowStockCount = (products ?? []).filter((p) => p.stock_quantity <= p.min_stock).length;

  return (
    <ModuleGuard moduleKey="inventario">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
            {lowStockCount > 0 && (
              <p className="text-sm text-red-600 flex items-center gap-1 mt-0.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                {lowStockCount} producto{lowStockCount !== 1 ? "s" : ""} con stock bajo
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Link
              href={`/t/${params.slug}/contabilidad/compras/nueva`}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" /> Nueva compra
            </Link>
            <Link href={`/t/${params.slug}/inventario/movimientos`} className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Movimientos</Link>
            <Link href={`/t/${params.slug}/inventario/nuevo`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
              <Plus className="w-4 h-4" /> Nuevo producto
            </Link>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Producto</th>
                <th className="px-6 py-3 text-left">SKU</th>
                <th className="px-6 py-3 text-left">Categoría</th>
                <th className="px-6 py-3 text-right">Stock</th>
                <th className="px-6 py-3 text-right">Mínimo</th>
                <th className="px-6 py-3 text-left">Alerta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products?.map((p) => {
                const lowStock = p.stock_quantity <= p.min_stock;
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{p.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-400">{p.sku ?? "-"}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{p.category ?? "-"}</td>
                    <td className={`px-6 py-3 text-sm font-semibold text-right ${lowStock ? "text-red-600" : "text-gray-900"}`}>
                      {p.stock_quantity} {p.unit ?? ""}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-400 text-right">{p.min_stock}</td>
                    <td className="px-6 py-3">
                      {lowStock ? (
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                          <Link
                            href={`/t/${params.slug}/contabilidad/compras/nueva`}
                            className="text-xs text-primary hover:underline"
                          >
                            Comprar
                          </Link>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {(!products || products.length === 0) && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-sm">No hay productos.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
