import { getPurchaseOrder, receivePurchaseOrder, cancelPurchaseOrder, createSupplierPayment } from "@/actions/contabilidad";
import ModuleGuard from "@/components/layout/ModuleGuard";
import Link from "next/link";
import { ArrowLeft, Package, CheckCircle2, XCircle, CreditCard } from "lucide-react";
import OrderActions from "./_components/OrderActions";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente de recibir",
  partial: "Pago parcial",
  received: "Recibida y pagada",
  cancelled: "Cancelada",
};
const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  partial: "bg-orange-100 text-orange-700 border-orange-200",
  received: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
};

const PAYMENT_LABEL: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  check: "Cheque",
};

export default async function OrdenDetallePage({
  params,
}: {
  params: { slug: string; orderId: string };
}) {
  const order = await getPurchaseOrder(params.orderId);

  if (!order) {
    return (
      <div className="p-6 text-center text-gray-400">
        Orden no encontrada.{" "}
        <Link href={`/t/${params.slug}/contabilidad/compras`} className="text-primary hover:underline">
          Volver
        </Link>
      </div>
    );
  }

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  const supplier = order.suppliers as unknown as { id: string; name: string; phone: string | null; email: string | null } | null;
  const items = order.purchase_order_items as unknown as {
    id: string;
    description: string;
    quantity: number;
    unit_cost: number;
    product_id: string | null;
    products: { name: string; unit: string | null } | null;
  }[];
  const payments = order.supplier_payments as unknown as {
    id: string;
    amount: number;
    payment_method: string;
    notes: string | null;
    paid_at: string;
  }[];

  const saldo = order.total_amount - order.paid_amount;
  const isCancelled = order.status === "cancelled";

  return (
    <ModuleGuard moduleKey="contabilidad">
      <div className="p-6 max-w-4xl">
        <Link
          href={`/t/${params.slug}/contabilidad/compras`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a Compras
        </Link>

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900 font-mono">{order.order_number}</h1>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLOR[order.status]}`}>
                {STATUS_LABEL[order.status]}
              </span>
            </div>
            {supplier && (
              <p className="text-sm text-gray-500">
                Proveedor: <span className="font-medium text-gray-700">{supplier.name}</span>
                {supplier.phone && <span className="ml-2 text-gray-400">· {supplier.phone}</span>}
              </p>
            )}
            {order.expected_date && (
              <p className="text-sm text-gray-400 mt-0.5">
                Entrega esperada: {new Date(order.expected_date).toLocaleDateString("es-PY")}
              </p>
            )}
          </div>

          {/* Action buttons via client component */}
          {!isCancelled && (
            <OrderActions
              orderId={order.id}
              supplierId={supplier?.id ?? null}
              slug={params.slug}
              status={order.status}
              saldo={saldo}
              totalAmount={order.total_amount}
              receivePurchaseOrder={receivePurchaseOrder}
              cancelPurchaseOrder={cancelPurchaseOrder}
              createSupplierPayment={createSupplierPayment}
            />
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Total de la orden</p>
            <p className="text-xl font-bold text-gray-900">{fmt(order.total_amount)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Pagado</p>
            <p className="text-xl font-bold text-green-600">{fmt(order.paid_amount)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Saldo pendiente</p>
            <p className={`text-xl font-bold ${saldo > 0 ? "text-orange-600" : "text-gray-400"}`}>
              {saldo > 0 ? fmt(saldo) : "—"}
            </p>
          </div>
        </div>

        {/* Items */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-4">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Ítems de la orden</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Descripción</th>
                <th className="px-5 py-3 text-left">Producto en inventario</th>
                <th className="px-5 py-3 text-right">Cantidad</th>
                <th className="px-5 py-3 text-right">Costo unit.</th>
                <th className="px-5 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items?.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 text-sm text-gray-900">{item.description}</td>
                  <td className="px-5 py-3 text-sm text-gray-500">
                    {item.products ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                        {item.products.name}
                        {item.products.unit && <span className="text-gray-400">({item.products.unit})</span>}
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm text-right text-gray-700">{item.quantity}</td>
                  <td className="px-5 py-3 text-sm text-right text-gray-700">{fmt(item.unit_cost)}</td>
                  <td className="px-5 py-3 text-sm text-right font-semibold text-gray-900">
                    {fmt(item.quantity * item.unit_cost)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 border-t border-gray-100">
              <tr>
                <td colSpan={4} className="px-5 py-3 text-sm font-semibold text-right text-gray-700">Total</td>
                <td className="px-5 py-3 text-sm font-bold text-right text-gray-900">{fmt(order.total_amount)}</td>
              </tr>
            </tfoot>
          </table>

          {order.status === "received" && (
            <div className="px-5 py-3 bg-green-50 border-t border-green-100 flex items-center gap-2 text-sm text-green-700">
              <CheckCircle2 className="w-4 h-4" />
              Mercadería recibida el{" "}
              {order.received_at
                ? new Date(order.received_at).toLocaleDateString("es-PY", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : "—"}
              . El stock del inventario fue actualizado automáticamente.
            </div>
          )}
        </div>

        {/* Payments */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Pagos realizados</h2>
          </div>

          {(!payments || payments.length === 0) ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">
              <XCircle className="w-6 h-6 mx-auto mb-2 text-gray-200" />
              Sin pagos registrados
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-5 py-3 text-left">Fecha</th>
                  <th className="px-5 py-3 text-left">Método</th>
                  <th className="px-5 py-3 text-left">Notas</th>
                  <th className="px-5 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 text-sm text-gray-500">
                      {new Date(p.paid_at).toLocaleDateString("es-PY")}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-700">
                      {PAYMENT_LABEL[p.payment_method] ?? p.payment_method}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-400">{p.notes ?? "—"}</td>
                    <td className="px-5 py-3 text-sm font-semibold text-right text-green-600">
                      {fmt(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {order.notes && (
            <div className="px-5 py-3 border-t border-gray-100 text-sm text-gray-500">
              <span className="font-medium text-gray-700">Notas:</span> {order.notes}
            </div>
          )}
        </div>
      </div>
    </ModuleGuard>
  );
}
