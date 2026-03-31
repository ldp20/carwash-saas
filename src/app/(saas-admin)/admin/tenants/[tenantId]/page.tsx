import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ArrowLeft, Settings2, Calendar, Clock } from "lucide-react";
import { notFound } from "next/navigation";
import TenantStatusForm from "./_components/TenantStatusForm";
import TenantPlanBillingForm from "./_components/TenantPlanBillingForm";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  trial: "bg-blue-100 text-blue-700",
  suspended: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-700",
};
const STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  trial: "Prueba",
  suspended: "Suspendido",
  cancelled: "Cancelado",
};

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-PY", {
    day: "numeric", month: "long", year: "numeric",
  });
}

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default async function TenantDetailPage({ params }: { params: { tenantId: string } }) {
  const supabase = await createClient();

  const [tenantRes, usersRes, plansRes] = await Promise.all([
    supabase
      .from("tenants")
      .select("*, plans(id, name, label)")
      .eq("id", params.tenantId)
      .single(),
    supabase
      .from("tenant_users")
      .select("*, profiles(full_name)")
      .eq("tenant_id", params.tenantId),
    supabase
      .from("plans")
      .select("id, label, price_monthly")
      .order("price_monthly"),
  ]);

  const tenant = tenantRes.data;
  if (!tenant) notFound();

  const users = usersRes.data ?? [];
  const plans = plansRes.data ?? [];
  const plan = tenant.plans as { id: string; name: string; label: string } | null;

  type TenantWithBilling = typeof tenant & { next_payment_at: string | null; last_paid_at: string | null };
  const t = tenant as TenantWithBilling;

  const days = daysUntil(t.next_payment_at);
  const isOverdue = days !== null && days < 0;
  const isDueSoon = days !== null && days >= 0 && days <= 7;

  return (
    <div className="p-8 max-w-3xl">
      <Link href="/admin/tenants" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Volver a clientes
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tenant.name}</h1>
          <p className="text-gray-400 text-sm mt-1">/{tenant.slug}</p>
        </div>
        <Link
          href={`/admin/tenants/${tenant.id}/modules`}
          className="flex items-center gap-2 text-sm text-primary border border-primary/20 px-3 py-2 rounded-lg hover:bg-primary/5 transition-colors"
        >
          <Settings2 className="w-4 h-4" />
          Gestionar módulos
        </Link>
      </div>

      {/* Alerta de pago vencido o próximo */}
      {isOverdue && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <Clock className="w-4 h-4 flex-shrink-0" />
          Pago vencido hace {Math.abs(days!)} día{Math.abs(days!) !== 1 ? "s" : ""}
        </div>
      )}
      {isDueSoon && (
        <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 text-sm text-yellow-700 flex items-center gap-2">
          <Clock className="w-4 h-4 flex-shrink-0" />
          Próximo pago en {days} día{days !== 1 ? "s" : ""} ({fmt(t.next_payment_at)})
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Info card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 col-span-2">
          <h2 className="font-semibold text-gray-900 mb-4">Información general</h2>
          <dl className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-gray-400">Email</dt>
              <dd className="font-medium text-gray-900">{tenant.email}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Teléfono</dt>
              <dd className="font-medium text-gray-900">{tenant.phone ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-gray-400">Estado</dt>
              <dd>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[tenant.status] ?? ""}`}>
                  {STATUS_LABELS[tenant.status] ?? tenant.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Fecha de ingreso</dt>
              <dd className="font-medium text-gray-900">{fmt(tenant.created_at)}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" /> Último pago</dt>
              <dd className={`font-medium ${t.last_paid_at ? "text-gray-900" : "text-gray-400"}`}>
                {fmt(t.last_paid_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" /> Próximo pago</dt>
              <dd className={`font-medium ${isOverdue ? "text-red-600" : isDueSoon ? "text-yellow-600" : t.next_payment_at ? "text-gray-900" : "text-gray-400"}`}>
                {fmt(t.next_payment_at)}
                {days !== null && (
                  <span className="text-xs ml-1 text-gray-400">
                    ({isOverdue ? `vencido` : `en ${days}d`})
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        {/* Plan + billing */}
        <TenantPlanBillingForm
          tenantId={tenant.id}
          currentPlanId={plan?.id ?? ""}
          plans={plans}
          lastPaidAt={t.last_paid_at ?? null}
          nextPaymentAt={t.next_payment_at ?? null}
        />

        {/* Status control */}
        <TenantStatusForm tenantId={tenant.id} currentStatus={tenant.status} />

        {/* Users */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Usuarios ({users.length})</h2>
          <div className="space-y-2">
            {users.map((u) => {
              const profile = u.profiles as unknown as { full_name: string | null } | null;
              return (
                <div key={u.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{profile?.full_name ?? "Sin nombre"}</span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{u.role}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
