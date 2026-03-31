import { createClient } from "@/lib/supabase/server";
import ModuleGuard from "@/components/layout/ModuleGuard";
import { DollarSign, Receipt, Calendar, Package } from "lucide-react";

async function getDashboardStats(tenantId: string) {
  const supabase = await createClient();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [ticketsRes, revenueRes, appointmentsRes, lowStockRes] = await Promise.all([
    supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .gte("created_at", today.toISOString()),
    supabase
      .from("tickets")
      .select("total")
      .eq("tenant_id", tenantId)
      .eq("payment_status", "paid")
      .gte("created_at", today.toISOString()),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .gte("scheduled_at", today.toISOString()),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .filter("stock_quantity", "lte", "min_stock"),
  ]);

  const revenue = revenueRes.data?.reduce((sum, t) => sum + (t.total ?? 0), 0) ?? 0;

  return {
    ticketsToday: ticketsRes.count ?? 0,
    revenueToday: revenue,
    appointmentsToday: appointmentsRes.count ?? 0,
    lowStockCount: lowStockRes.count ?? 0,
  };
}

async function getRecentTickets(tenantId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tickets")
    .select("id, ticket_number, total, payment_method, created_at, vehicle_types(name)")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(5);
  return data ?? [];
}

export default async function DashboardPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: tenantUser } = await supabase
    .from("tenant_users")
    .select("tenant_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();

  if (!tenantUser) return null;

  const [stats, recentTickets] = await Promise.all([
    getDashboardStats(tenantUser.tenant_id),
    getRecentTickets(tenantUser.tenant_id),
  ]);

  return (
    <ModuleGuard moduleKey="dashboard">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString("es-PY", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <KPICard
            label="Ingresos hoy"
            value={`Gs. ${Math.round(stats.revenueToday).toLocaleString("es-PY")}`}
            icon={DollarSign}
            color="bg-green-50 text-green-600"
          />
          <KPICard
            label="Tickets hoy"
            value={stats.ticketsToday.toString()}
            icon={Receipt}
            color="bg-blue-50 text-blue-600"
          />
          <KPICard
            label="Citas hoy"
            value={stats.appointmentsToday.toString()}
            icon={Calendar}
            color="bg-purple-50 text-purple-600"
          />
          <KPICard
            label="Stock bajo"
            value={stats.lowStockCount.toString()}
            icon={Package}
            color={stats.lowStockCount > 0 ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-400"}
          />
        </div>

        {/* Recent tickets */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Últimos tickets</h2>
            <a href={`/t/${params.slug}/caja/tickets`} className="text-sm text-primary hover:underline">
              Ver todos
            </a>
          </div>
          {recentTickets.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-400 text-sm">No hay tickets hoy aún.</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-50">
                  <th className="px-6 py-3 text-left">Ticket</th>
                  <th className="px-6 py-3 text-left">Vehículo</th>
                  <th className="px-6 py-3 text-left">Método</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentTickets.map((t) => {
                  const vt = t.vehicle_types as unknown as { name: string } | null;
                  return (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm font-medium text-gray-900">{t.ticket_number}</td>
                      <td className="px-6 py-3 text-sm text-gray-500">{vt?.name ?? "-"}</td>
                      <td className="px-6 py-3 text-sm text-gray-500 capitalize">{t.payment_method}</td>
                      <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">
                        Gs. {Math.round(t.total).toLocaleString("es-PY")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </ModuleGuard>
  );
}

function KPICard({
  label, value, icon: Icon, color,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-500">{label}</p>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
