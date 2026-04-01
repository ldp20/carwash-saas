import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ReportesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase
    .from("tenant_users").select("tenant_id")
    .eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [ticketsRes, itemsRes] = await Promise.all([
    supabase
      .from("tickets")
      .select("id, total, subtotal, discount, payment_method, created_at, vehicle_types(name)")
      .eq("tenant_id", tu.tenant_id)
      .eq("payment_status", "paid")
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: false }),
    supabase
      .from("ticket_items")
      .select("name, price, type, tickets!inner(tenant_id, payment_status, created_at)")
      .eq("tickets.tenant_id", tu.tenant_id)
      .eq("tickets.payment_status", "paid")
      .gte("tickets.created_at", thirtyDaysAgo.toISOString()),
  ]);

  const tickets = ticketsRes.data ?? [];
  const items   = itemsRes.data ?? [];

  // KPIs
  const totalRevenue = tickets.reduce((sum, t) => sum + (t.total ?? 0), 0);
  const totalTickets = tickets.length;
  const avgTicket    = totalTickets > 0 ? totalRevenue / totalTickets : 0;
  const totalDiscount = tickets.reduce((sum, t) => sum + (t.discount ?? 0), 0);

  // Por método de pago
  const byPayment = tickets.reduce<Record<string, { count: number; amount: number }>>((acc, t) => {
    const pm = t.payment_method;
    if (!acc[pm]) acc[pm] = { count: 0, amount: 0 };
    acc[pm].count++;
    acc[pm].amount += t.total ?? 0;
    return acc;
  }, {});

  // Por tipo de vehículo
  const byVehicle = tickets.reduce<Record<string, { count: number; amount: number }>>((acc, t) => {
    const vt = (t.vehicle_types as unknown as { name: string } | null)?.name ?? "Sin tipo";
    if (!acc[vt]) acc[vt] = { count: 0, amount: 0 };
    acc[vt].count++;
    acc[vt].amount += t.total ?? 0;
    return acc;
  }, {});

  // Rendimiento de servicios (top 10 por ingresos)
  const byService = items.reduce<Record<string, { count: number; revenue: number }>>((acc, item) => {
    const name = item.name;
    if (!acc[name]) acc[name] = { count: 0, revenue: 0 };
    acc[name].count++;
    acc[name].revenue += item.price ?? 0;
    return acc;
  }, {});
  const topServices = Object.entries(byService)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 10);

  const maxServiceRevenue = topServices[0]?.[1].revenue ?? 1;

  const PM_LABELS: Record<string, string> = { cash: "Efectivo", card: "Tarjeta", transfer: "Transferencia" };
  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  return (
    <ModuleGuard moduleKey="reportes">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
            <p className="text-gray-500 text-sm">Últimos 30 días</p>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: "Ingresos totales",  value: fmt(totalRevenue), sub: `${totalTickets} tickets` },
            { label: "Ticket promedio",   value: fmt(avgTicket),    sub: "por servicio" },
            { label: "Descuentos dados",  value: fmt(totalDiscount), sub: "acumulado" },
            { label: "Servicios vendidos",value: items.length.toString(), sub: "ítems facturados" },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <p className="text-xs text-gray-400 mb-1">{kpi.label}</p>
              <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{kpi.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Por método de pago */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Por método de pago</h2>
            <div className="space-y-3">
              {Object.entries(byPayment).map(([pm, data]) => (
                <div key={pm}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600">{PM_LABELS[pm] ?? pm}</span>
                    <span className="font-semibold text-gray-900">{fmt(data.amount)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${(data.amount / totalRevenue) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{data.count} tickets</p>
                </div>
              ))}
              {Object.keys(byPayment).length === 0 && (
                <p className="text-sm text-gray-400">Sin datos</p>
              )}
            </div>
          </div>

          {/* Por tipo de vehículo */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Por tipo de vehículo</h2>
            <div className="space-y-3">
              {Object.entries(byVehicle)
                .sort((a, b) => b[1].amount - a[1].amount)
                .map(([vt, data]) => (
                  <div key={vt}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">{vt}</span>
                      <span className="font-semibold text-gray-900">{fmt(data.amount)}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-400 rounded-full"
                        style={{ width: `${(data.amount / totalRevenue) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{data.count} tickets</p>
                  </div>
                ))}
              {Object.keys(byVehicle).length === 0 && (
                <p className="text-sm text-gray-400">Sin datos</p>
              )}
            </div>
          </div>
        </div>

        {/* Rendimiento de servicios */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Rendimiento por servicio / combo</h2>
          {topServices.length === 0 ? (
            <p className="text-sm text-gray-400">Sin datos</p>
          ) : (
            <div className="space-y-3">
              {topServices.map(([name, data]) => (
                <div key={name} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium truncate">{name}</span>
                      <span className="text-gray-900 font-semibold ml-2 flex-shrink-0">{fmt(data.revenue)}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-400 rounded-full transition-all"
                        style={{ width: `${(data.revenue / maxServiceRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 w-16">
                    <p className="text-xs font-semibold text-gray-700">{data.count}x</p>
                    <p className="text-xs text-gray-400">vendidos</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimos tickets */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Últimos tickets</h2>
          <div className="space-y-2">
            {tickets.slice(0, 8).map((t) => {
              const vt = (t.vehicle_types as unknown as { name: string } | null)?.name ?? "Vehículo";
              return (
                <div key={t.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-gray-700">{vt}</span>
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                      {PM_LABELS[t.payment_method] ?? t.payment_method}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-primary">{fmt(t.total)}</span>
                    <span className="text-gray-400 ml-2 text-xs">{new Date(t.created_at).toLocaleDateString("es-PY")}</span>
                  </div>
                </div>
              );
            })}
            {tickets.length === 0 && <p className="text-sm text-gray-400">No hay tickets en los últimos 30 días.</p>}
          </div>
        </div>
      </div>
    </ModuleGuard>
  );
}
