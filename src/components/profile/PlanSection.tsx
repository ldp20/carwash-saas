"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CreditCard, CheckCircle2, Loader2, ArrowUpCircle, Clock, AlertCircle } from "lucide-react";

type Plan = {
  id: string; name: string; label: string;
  price_monthly: number; description: string | null;
};

type BillingInfo = {
  plan: Plan | null;
  last_paid_at: string | null;
  next_payment_at: string | null;
  status: string;
  daysLeft: number | null;
};

const PLAN_FEATURES: Record<string, string[]> = {
  basico:     ["Dashboard", "Caja / POS", "Servicios", "Clientes", "1 sucursal"],
  pro:        ["Todo Básico", "Agenda", "Empleados", "Reportes", "Notificaciones", "Contabilidad"],
  enterprise: ["Todo Pro", "Inventario", "Multi-sucursal", "Soporte prioritario"],
};

export default function PlanSection({
  billing,
  allPlans,
  tenantId,
  slug,
}: {
  billing: BillingInfo;
  allPlans: Plan[];
  tenantId: string;
  slug: string;
}) {
  const router = useRouter();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  const daysLeft = billing.daysLeft;
  const billingStatus =
    daysLeft === null ? null :
    daysLeft < 0     ? "overdue" :
    daysLeft <= 3    ? "danger"  :
    daysLeft <= 7    ? "warning" : "ok";

  async function handleChangePlan(planId: string) {
    if (planId === billing.plan?.id) return;
    setLoadingPlanId(planId);
    try {
      const res = await fetch("/api/payments/bancard/plan-change", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ tenant_id: tenantId, plan_id: planId }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error ?? "Error al iniciar el pago");
      } else {
        router.push(`/checkout/${data.paymentIntentId}?pid=${data.processId}`);
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setLoadingPlanId(null);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
        <CreditCard className="w-4 h-4 text-gray-500" />
        <h2 className="font-semibold text-gray-900 text-sm">Plan y facturación</h2>
      </div>

      <div className="p-6 space-y-5">
        {/* Plan actual */}
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-primary font-semibold uppercase tracking-wide mb-0.5">
              Plan actual
            </p>
            <p className="text-xl font-bold text-gray-900">{billing.plan?.label ?? "—"}</p>
            <p className="text-lg font-semibold text-primary mt-0.5">
              {billing.plan ? fmt(billing.plan.price_monthly) : "—"}
              <span className="text-sm text-gray-400 font-normal">/mes</span>
            </p>
          </div>

          {/* Estado de facturación */}
          <div className="text-right flex-shrink-0">
            {billing.last_paid_at && (
              <p className="text-xs text-gray-400 mb-1">
                Último pago:{" "}
                <span className="text-gray-600 font-medium">
                  {new Date(billing.last_paid_at).toLocaleDateString("es-PY")}
                </span>
              </p>
            )}
            {billing.next_payment_at && (
              <div className={`flex items-center gap-1.5 justify-end text-xs font-medium rounded-full px-2.5 py-1 ${
                billingStatus === "overdue"  ? "bg-red-100 text-red-700"    :
                billingStatus === "danger"   ? "bg-orange-100 text-orange-700" :
                billingStatus === "warning"  ? "bg-yellow-100 text-yellow-700" :
                "bg-green-100 text-green-700"
              }`}>
                {billingStatus === "overdue" ? (
                  <><AlertCircle className="w-3 h-3" /> Vencido</>
                ) : billingStatus === "danger" ? (
                  <><AlertCircle className="w-3 h-3" /> Vence en {daysLeft}d</>
                ) : billingStatus === "warning" ? (
                  <><Clock className="w-3 h-3" /> Vence en {daysLeft}d</>
                ) : (
                  <><CheckCircle2 className="w-3 h-3" /> Al día — {daysLeft}d</>
                )}
              </div>
            )}
            {!billing.next_payment_at && (
              <span className="text-xs text-gray-400">Sin fecha de renovación</span>
            )}
          </div>
        </div>

        {/* Cambiar de plan */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-1.5">
            <ArrowUpCircle className="w-4 h-4 text-primary" />
            Cambiar plan
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {allPlans.map((plan) => {
              const isCurrent = plan.id === billing.plan?.id;
              const isLoading = loadingPlanId === plan.id;
              const features  = PLAN_FEATURES[plan.name] ?? [];

              return (
                <div
                  key={plan.id}
                  className={`relative border rounded-xl p-4 flex flex-col ${
                    isCurrent
                      ? "border-primary bg-primary/5"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {isCurrent && (
                    <span className="absolute -top-2.5 left-3 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Actual
                    </span>
                  )}
                  <p className={`font-bold text-sm mb-0.5 ${isCurrent ? "text-primary" : "text-gray-900"}`}>
                    {plan.label}
                  </p>
                  <p className="text-base font-semibold text-gray-900 mb-2">
                    {fmt(plan.price_monthly)}
                    <span className="text-xs text-gray-400 font-normal">/mes</span>
                  </p>
                  <ul className="space-y-1 mb-4 flex-1">
                    {features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5 text-xs text-gray-500">
                        <CheckCircle2 className="w-3 h-3 text-green-500 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => handleChangePlan(plan.id)}
                    disabled={isCurrent || isLoading || loadingPlanId !== null}
                    className={`w-full py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      isCurrent
                        ? "bg-primary/10 text-primary cursor-default"
                        : "bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : isCurrent ? (
                      "Plan activo"
                    ) : (
                      "Cambiar a este"
                    )}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            El cambio de plan se hace efectivo al completar el pago. Se cobra el precio del nuevo plan.
          </p>
        </div>
      </div>
    </div>
  );
}
