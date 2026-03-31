import { createAdminClient } from "@/lib/supabase/admin";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { CreditCard, CheckCircle2, XCircle, Clock, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: React.ElementType }
> = {
  approved:          { label: "Aprobado",     color: "bg-green-100 text-green-700 border-green-200",  icon: CheckCircle2 },
  pending:           { label: "Pendiente",    color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Clock },
  processing:        { label: "Procesando",   color: "bg-blue-100 text-blue-700 border-blue-200",     icon: RefreshCw },
  rejected:          { label: "Rechazado",    color: "bg-red-100 text-red-700 border-red-200",        icon: XCircle },
  cancelled:         { label: "Cancelado",    color: "bg-gray-100 text-gray-600 border-gray-200",     icon: XCircle },
  expired:           { label: "Expirado",     color: "bg-gray-100 text-gray-500 border-gray-200",     icon: AlertCircle },
  provisioning_error:{ label: "Error alta",   color: "bg-orange-100 text-orange-700 border-orange-200", icon: AlertCircle },
};

async function getPaymentData(status?: string) {
  const supabase = createAdminClient();

  let query = supabase
    .from("payment_intents")
    .select("id, shop_process_id, status, amount, plan_id, business_name, owner_name, email, phone, created_at, processed_at, tenant_id, plans(label)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data } = await query;

  // Totales
  const { data: stats } = await supabase
    .from("payment_intents")
    .select("status, amount");

  const totals = {
    approved:   stats?.filter((r) => r.status === "approved").length ?? 0,
    rejected:   stats?.filter((r) => r.status === "rejected").length ?? 0,
    processing: stats?.filter((r) => ["pending","processing"].includes(r.status)).length ?? 0,
    revenue:    stats?.filter((r) => r.status === "approved").reduce((s, r) => s + (r.amount ?? 0), 0) ?? 0,
  };

  return { intents: data ?? [], totals };
}

export default async function PagosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const { intents, totals } = await getPaymentData(status);

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  const FILTERS = [
    { value: "all",        label: "Todos" },
    { value: "approved",   label: "Aprobados" },
    { value: "processing", label: "Procesando" },
    { value: "rejected",   label: "Rechazados" },
    { value: "cancelled",  label: "Cancelados" },
    { value: "expired",    label: "Expirados" },
    { value: "provisioning_error", label: "Error alta" },
  ];

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Historial de pagos</h1>
        <p className="text-sm text-gray-500 mt-1">
          Todos los intentos de registro y pagos de suscripción
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        <StatCard
          label="Ingresos totales"
          value={fmt(totals.revenue)}
          icon={CreditCard}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          label="Pagos aprobados"
          value={String(totals.approved)}
          icon={CheckCircle2}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="En proceso"
          value={String(totals.processing)}
          icon={Clock}
          color="bg-yellow-50 text-yellow-600"
        />
        <StatCard
          label="Rechazados"
          value={String(totals.rejected)}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {FILTERS.map((f) => {
          const active = (status ?? "all") === f.value;
          return (
            <Link
              key={f.value}
              href={f.value === "all" ? "/admin/pagos" : `/admin/pagos?status=${f.value}`}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {intents.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <CreditCard className="w-8 h-8 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No hay registros con este filtro</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Negocio / Email</th>
                <th className="px-5 py-3 text-left">Plan</th>
                <th className="px-5 py-3 text-right">Monto</th>
                <th className="px-5 py-3 text-center">Estado</th>
                <th className="px-5 py-3 text-left">Fecha</th>
                <th className="px-5 py-3 text-left">Procesado</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {intents.map((intent) => {
                const cfg = STATUS_CONFIG[intent.status] ?? STATUS_CONFIG["pending"];
                const Icon = cfg.icon;
                const plan = intent.plans as unknown as { label: string } | null;
                return (
                  <tr key={intent.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 truncate max-w-[200px]">
                        {intent.business_name}
                      </p>
                      <p className="text-xs text-gray-400">{intent.email}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {plan?.label ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-gray-900">
                      {intent.amount ? fmt(intent.amount) : "—"}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}
                      >
                        <Icon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">
                      {formatDistanceToNow(new Date(intent.created_at), {
                        addSuffix: true,
                        locale: es,
                      })}
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {intent.processed_at
                        ? formatDistanceToNow(new Date(intent.processed_at), {
                            addSuffix: true,
                            locale: es,
                          })
                        : "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {intent.tenant_id && (
                        <Link
                          href={`/admin/tenants/${intent.tenant_id}`}
                          className="text-xs text-primary hover:underline"
                        >
                          Ver cliente
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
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
      <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
    </div>
  );
}
