import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";

export default async function ReportesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  // Last 30 days revenue
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const { data: tickets } = await supabase
    .from("tickets")
    .select("total, payment_method, created_at, vehicle_types(name)")
    .eq("tenant_id", tu.tenant_id)
    .eq("payment_status", "paid")
    .gte("created_at", thirtyDaysAgo.toISOString())
    .order("created_at", { ascending: false });

  const totalRevenue = tickets?.reduce((sum, t) => sum + (t.total ?? 0), 0) ?? 0;
  const totalTickets = tickets?.length ?? 0;

  const byPaymentMethod = (tickets ?? []).reduce<Record<string, number>>((acc, t) => {
    acc[t.payment_method] = (acc[t.payment_method] ?? 0) + t.total;
    return acc;
  }, {});

  const PM_LABELS: Record<string, string> = { cash: "Efectivo", card: "Tarjeta", transfer: "Transferencia" };

  return (
    <ModuleGuard moduleKey="reportes">
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Reportes</h1>
        <p className="text-gray-500 text-sm mb-6">Últimos 30 días</p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-400 mb-1">Ingresos totales</p>
            <p className="text-3xl font-bold text-gray-900">Gs. {Math.round(totalRevenue).toLocaleString("es-PY")}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-400 mb-1">Tickets emitidos</p>
            <p className="text-3xl font-bold text-gray-900">{totalTickets}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-sm text-gray-400 mb-1">Ticket promedio</p>
            <p className="text-3xl font-bold text-gray-900">
              Gs. {totalTickets > 0 ? Math.round(totalRevenue / totalTickets).toLocaleString("es-PY") : 0}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* By payment method */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Por método de pago</h2>
            <div className="space-y-3">
              {Object.entries(byPaymentMethod).map(([method, amount]) => (
                <div key={method} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{PM_LABELS[method] ?? method}</span>
                  <span className="text-sm font-semibold text-gray-900">Gs. {Math.round(amount as number).toLocaleString("es-PY")}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent tickets */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Últimos 5 tickets</h2>
            <div className="space-y-2">
              {tickets?.slice(0, 5).map((t) => {
                const vt = t.vehicle_types as unknown as { name: string } | null;
                return (
                  <div key={Math.random()} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="text-gray-700">{vt?.name ?? "Vehículo"}</span>
                      <span className="text-gray-400 ml-2 text-xs">{new Date(t.created_at).toLocaleDateString("es-PY")}</span>
                    </div>
                    <span className="font-semibold text-primary">Gs. {Math.round(t.total).toLocaleString("es-PY")}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ModuleGuard>
  );
}
