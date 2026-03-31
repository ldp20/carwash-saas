import { createAdminClient } from "@/lib/supabase/admin";
import { Users, TrendingUp, AlertCircle, DollarSign, UserMinus, UserPlus, Activity } from "lucide-react";
import Link from "next/link";

// ─── Data fetching ─────────────────────────────────────────────────────────────

async function getAnalytics() {
  const supabase = createAdminClient();
  const now      = new Date();
  const startOfMonth    = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startLastMonth  = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const endLastMonth    = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();

  const [
    tenantsRes, activeRes, trialRes, suspendedRes,
    newThisMonthRes, newLastMonthRes,
    paymentsMonthRes, paymentsLastMonthRes,
    recentTenantsRes, recentPaymentsRes,
  ] = await Promise.all([
    supabase.from("tenants").select("id", { count: "exact", head: true }),
    supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "trial"),
    supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "suspended"),
    supabase.from("tenants").select("id", { count: "exact", head: true }).gte("created_at", startOfMonth),
    supabase.from("tenants").select("id", { count: "exact", head: true }).gte("created_at", startLastMonth).lte("created_at", endLastMonth),
    supabase.from("payment_intents").select("amount").eq("status", "approved").gte("processed_at", startOfMonth),
    supabase.from("payment_intents").select("amount").eq("status", "approved").gte("processed_at", startLastMonth).lte("processed_at", endLastMonth),
    supabase.from("tenants").select("id, name, email, status, plans(label), created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("payment_intents").select("id, business_name, email, amount, status, processed_at, plans(label)").eq("status", "approved").order("processed_at", { ascending: false }).limit(5),
  ]);

  const mrr       = (paymentsMonthRes.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
  const mrrLast   = (paymentsLastMonthRes.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
  const mrrGrowth = mrrLast === 0 ? 100 : Math.round(((mrr - mrrLast) / mrrLast) * 100);

  const newThis = newThisMonthRes.count ?? 0;
  const newLast = newLastMonthRes.count ?? 0;
  const newGrowth = newLast === 0 ? 100 : Math.round(((newThis - newLast) / newLast) * 100);

  const total      = tenantsRes.count ?? 0;
  const suspended  = suspendedRes.count ?? 0;
  const churnRate  = total === 0 ? 0 : Math.round((suspended / total) * 100);

  return {
    total,
    active:      activeRes.count ?? 0,
    trial:       trialRes.count ?? 0,
    suspended,
    mrr, mrrGrowth,
    newThis, newGrowth,
    churnRate,
    recentTenants:  recentTenantsRes.data ?? [],
    recentPayments: recentPaymentsRes.data ?? [],
  };
}

// ─── Components ──────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, icon: Icon, color, positive,
}: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; color: string; positive?: boolean;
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
      {sub && (
        <p className={`text-xs mt-1 font-medium ${positive === undefined ? "text-gray-400" : positive ? "text-green-600" : "text-red-500"}`}>
          {sub}
        </p>
      )}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  active:    "bg-green-100 text-green-700",
  trial:     "bg-blue-100 text-blue-700",
  suspended: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-600",
};
const STATUS_LABELS: Record<string, string> = {
  active: "Activo", trial: "Prueba", suspended: "Suspendido", cancelled: "Cancelado",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDashboard() {
  const d = await getAnalytics();
  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  return (
    <div className="p-8 space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Resumen general del SaaS</p>
      </div>

      {/* ── KPIs principales ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="MRR (este mes)"
          value={fmt(d.mrr)}
          sub={d.mrrGrowth >= 0 ? `▲ ${d.mrrGrowth}% vs mes anterior` : `▼ ${Math.abs(d.mrrGrowth)}% vs mes anterior`}
          icon={DollarSign}
          color="bg-green-50 text-green-600"
          positive={d.mrrGrowth >= 0}
        />
        <KpiCard
          label="Clientes activos"
          value={String(d.active)}
          sub={`${d.trial} en prueba`}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />
        <KpiCard
          label="Nuevos este mes"
          value={String(d.newThis)}
          sub={d.newGrowth >= 0 ? `▲ ${d.newGrowth}% vs mes anterior` : `▼ ${Math.abs(d.newGrowth)}% vs mes anterior`}
          icon={UserPlus}
          color="bg-purple-50 text-purple-600"
          positive={d.newGrowth >= 0}
        />
        <KpiCard
          label="Tasa de baja"
          value={`${d.churnRate}%`}
          sub={`${d.suspended} cuenta${d.suspended !== 1 ? "s" : ""} suspendida${d.suspended !== 1 ? "s" : ""}`}
          icon={UserMinus}
          color="bg-red-50 text-red-600"
          positive={d.churnRate === 0}
        />
      </div>

      {/* ── Estado general ── */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total clientes",  value: d.total,     icon: Users,       color: "bg-gray-50 text-gray-600"    },
          { label: "Activos",         value: d.active,    icon: TrendingUp,  color: "bg-green-50 text-green-600"  },
          { label: "En prueba",       value: d.trial,     icon: Activity,    color: "bg-yellow-50 text-yellow-600" },
          { label: "Suspendidos",     value: d.suspended, icon: AlertCircle, color: "bg-red-50 text-red-600"      },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tablas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Clientes recientes */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Clientes recientes</h2>
            <Link href="/admin/tenants" className="text-xs text-primary hover:underline">Ver todos</Link>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-50">
              {d.recentTenants.map((t) => {
                const plan = t.plans as unknown as { label: string } | null;
                return (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/tenants/${t.id}`} className="font-medium text-gray-900 hover:text-primary block truncate max-w-[160px]">
                        {t.name}
                      </Link>
                      <p className="text-xs text-gray-400">{plan?.label ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[t.status] ?? ""}`}>
                        {STATUS_LABELS[t.status] ?? t.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Últimos pagos aprobados */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Últimos pagos aprobados</h2>
            <Link href="/admin/pagos" className="text-xs text-primary hover:underline">Ver todos</Link>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-50">
              {d.recentPayments.length === 0 ? (
                <tr><td className="px-5 py-8 text-center text-gray-400 text-sm">Sin pagos aún</td></tr>
              ) : d.recentPayments.map((p) => {
                const plan = p.plans as unknown as { label: string } | null;
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 truncate max-w-[160px]">{p.business_name}</p>
                      <p className="text-xs text-gray-400">{plan?.label ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-green-600">
                      {fmt(p.amount ?? 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
