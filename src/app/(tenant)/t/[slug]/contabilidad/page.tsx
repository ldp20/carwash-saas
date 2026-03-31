import ModuleGuard from "@/components/layout/ModuleGuard";
import { getAccountingDashboard } from "@/actions/contabilidad";
import Link from "next/link";
import { BookOpen, TrendingUp, TrendingDown, Scale, Clock, Building, ShoppingCart } from "lucide-react";

function KPICard({
  title,
  value,
  icon: Icon,
  color,
  sub,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente",
  partial: "Pago parcial",
  received: "Recibida",
  cancelled: "Cancelada",
};
const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  partial: "bg-orange-100 text-orange-700",
  received: "bg-blue-100 text-blue-700",
  cancelled: "bg-gray-100 text-gray-500",
};

export default async function ContabilidadPage({ params }: { params: { slug: string } }) {
  const dashboard = await getAccountingDashboard();

  if (!dashboard) return null;

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  return (
    <ModuleGuard moduleKey="contabilidad">
      <div className="p-6 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Contabilidad</h1>
              <p className="text-sm text-gray-500 capitalize">{dashboard.monthLabel}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/t/${params.slug}/contabilidad/proveedores`}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Building className="w-4 h-4" /> Proveedores ({dashboard.supplierCount})
            </Link>
            <Link
              href={`/t/${params.slug}/contabilidad/compras`}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" /> Compras
            </Link>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Ingresos del mes"
            value={fmt(dashboard.income)}
            icon={TrendingUp}
            color="text-green-600"
            sub="Tickets cobrados + manuales"
          />
          <KPICard
            title="Egresos del mes"
            value={fmt(dashboard.expenses)}
            icon={TrendingDown}
            color="text-red-600"
            sub={`Proveedores: ${fmt(dashboard.supplierExpenses)}`}
          />
          <KPICard
            title="Balance neto"
            value={fmt(dashboard.netBalance)}
            icon={Scale}
            color={dashboard.netBalance >= 0 ? "text-green-600" : "text-red-600"}
            sub="Ingresos − Egresos"
          />
          <KPICard
            title="Cuentas por pagar"
            value={fmt(dashboard.totalPending)}
            icon={Clock}
            color="text-orange-600"
            sub={`${dashboard.pendingOrders.length} órdenes pendientes`}
          />
        </div>

        {/* Pending orders */}
        {dashboard.pendingOrders.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Órdenes con saldo pendiente</h2>
              <Link
                href={`/t/${params.slug}/contabilidad/compras`}
                className="text-sm text-primary hover:underline"
              >
                Ver todas
              </Link>
            </div>
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-5 py-3 text-left">Orden</th>
                  <th className="px-5 py-3 text-left">Proveedor</th>
                  <th className="px-5 py-3 text-left">Estado</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Pagado</th>
                  <th className="px-5 py-3 text-right">Saldo</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {dashboard.pendingOrders.map((order) => {
                  const saldo = order.total_amount - order.paid_amount;
                  const supplier = order.suppliers as unknown as { name: string } | null;
                  return (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 text-sm font-mono text-gray-700">{order.order_number}</td>
                      <td className="px-5 py-3 text-sm text-gray-700">{supplier?.name ?? "—"}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLOR[order.status] ?? ""}`}>
                          {STATUS_LABEL[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-right text-gray-700">{fmt(order.total_amount)}</td>
                      <td className="px-5 py-3 text-sm text-right text-green-600">{fmt(order.paid_amount)}</td>
                      <td className="px-5 py-3 text-sm text-right font-semibold text-orange-600">{fmt(saldo)}</td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/t/${params.slug}/contabilidad/compras/${order.id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {dashboard.pendingOrders.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
            <ShoppingCart className="w-8 h-8 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Sin órdenes de compra pendientes</p>
            <Link
              href={`/t/${params.slug}/contabilidad/compras/nueva`}
              className="inline-block mt-3 text-sm text-primary hover:underline"
            >
              Crear primera orden de compra
            </Link>
          </div>
        )}
      </div>
    </ModuleGuard>
  );
}
