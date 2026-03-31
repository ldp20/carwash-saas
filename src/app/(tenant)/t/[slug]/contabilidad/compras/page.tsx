import ModuleGuard from "@/components/layout/ModuleGuard";
import { getPurchaseOrders } from "@/actions/contabilidad";
import Link from "next/link";
import { ArrowLeft, Plus, ShoppingCart } from "lucide-react";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente",
  partial: "Pago parcial",
  received: "Recibida",
  cancelled: "Cancelada",
};
const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  partial: "bg-orange-100 text-orange-700",
  received: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default async function ComprasPage({ params }: { params: { slug: string } }) {
  const orders = await getPurchaseOrders();

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  return (
    <ModuleGuard moduleKey="contabilidad">
      <div className="p-6 max-w-5xl">
        <Link
          href={`/t/${params.slug}/contabilidad`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a Contabilidad
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Órdenes de compra</h1>
            <p className="text-sm text-gray-500">{orders.length} orden{orders.length !== 1 ? "es" : ""} registrada{orders.length !== 1 ? "s" : ""}</p>
          </div>
          <Link
            href={`/t/${params.slug}/contabilidad/compras/nueva`}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nueva orden
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm mb-3">No hay órdenes de compra todavía</p>
            <Link
              href={`/t/${params.slug}/contabilidad/compras/nueva`}
              className="text-primary text-sm hover:underline"
            >
              Crear primera orden
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-5 py-3 text-left">N° Orden</th>
                  <th className="px-5 py-3 text-left">Proveedor</th>
                  <th className="px-5 py-3 text-left">Estado</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Pagado</th>
                  <th className="px-5 py-3 text-right">Saldo</th>
                  <th className="px-5 py-3 text-left">Fecha</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => {
                  const saldo = order.total_amount - order.paid_amount;
                  const supplier = order.suppliers as unknown as { name: string } | null;
                  return (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 text-sm font-mono text-gray-700">{order.order_number}</td>
                      <td className="px-5 py-3 text-sm text-gray-700">{supplier?.name ?? <span className="text-gray-400">Sin proveedor</span>}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLOR[order.status] ?? ""}`}>
                          {STATUS_LABEL[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-right text-gray-700">{fmt(order.total_amount)}</td>
                      <td className="px-5 py-3 text-sm text-right text-green-600">{fmt(order.paid_amount)}</td>
                      <td className={`px-5 py-3 text-sm text-right font-semibold ${saldo > 0 ? "text-orange-600" : "text-gray-400"}`}>
                        {saldo > 0 ? fmt(saldo) : "—"}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-400">
                        {new Date(order.created_at).toLocaleDateString("es-PY")}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/t/${params.slug}/contabilidad/compras/${order.id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          Ver detalle
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ModuleGuard>
  );
}
