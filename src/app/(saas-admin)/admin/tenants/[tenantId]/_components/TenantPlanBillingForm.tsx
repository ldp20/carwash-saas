"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateTenantPlanAndBilling } from "@/actions/tenants";
import { Loader2, CreditCard } from "lucide-react";

type Plan = { id: string; label: string; price_monthly: number };

interface Props {
  tenantId: string;
  currentPlanId: string;
  plans: Plan[];
  lastPaidAt: string | null;
  nextPaymentAt: string | null;
}

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export default function TenantPlanBillingForm({
  tenantId,
  currentPlanId,
  plans,
  lastPaidAt,
  nextPaymentAt,
}: Props) {
  const [planId, setPlanId] = useState(currentPlanId);
  const [lastPaid, setLastPaid] = useState(toDateInput(lastPaidAt));
  const [nextPayment, setNextPayment] = useState(toDateInput(nextPaymentAt));
  const [saving, setSaving] = useState(false);

  const isDirty =
    planId !== currentPlanId ||
    lastPaid !== toDateInput(lastPaidAt) ||
    nextPayment !== toDateInput(nextPaymentAt);

  async function handleSave() {
    setSaving(true);
    const result = await updateTenantPlanAndBilling(
      tenantId,
      planId,
      lastPaid || null,
      nextPayment || null
    );
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Cambios guardados");
    }
  }

  // Auto-calculate next payment: last paid + 30 days
  function autoNextPayment() {
    if (!lastPaid) return;
    const d = new Date(lastPaid);
    d.setDate(d.getDate() + 30);
    setNextPayment(d.toISOString().slice(0, 10));
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 col-span-2">
      <div className="flex items-center gap-2 mb-4">
        <CreditCard className="w-4 h-4 text-gray-400" />
        <h2 className="font-semibold text-gray-900">Plan y facturación</h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Plan selector */}
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
            Plan actual
          </label>
          <div className="grid grid-cols-3 gap-2">
            {plans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlanId(p.id)}
                className={`px-3 py-2.5 rounded-lg text-sm text-left border-2 transition-colors ${
                  planId === p.id
                    ? "border-primary bg-primary/5"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <p className={`font-semibold ${planId === p.id ? "text-primary" : "text-gray-700"}`}>
                  {p.label}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Gs. {Math.round(p.price_monthly).toLocaleString("es-PY")}/mes
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Last payment */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">
            Último pago
          </label>
          <input
            type="date"
            value={lastPaid}
            onChange={(e) => setLastPaid(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {/* Next payment */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">
            Próximo pago
          </label>
          <div className="flex gap-2">
            <input
              type="date"
              value={nextPayment}
              onChange={(e) => setNextPayment(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              type="button"
              onClick={autoNextPayment}
              title="Calcular automáticamente (+30 días desde último pago)"
              className="px-2.5 py-2 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500 whitespace-nowrap"
            >
              +30d
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            El botón +30d calcula automáticamente desde el último pago.
          </p>
        </div>
      </div>

      {/* Save button */}
      <div className="flex justify-end mt-4 pt-3 border-t border-gray-100">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !isDirty}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-40 transition-colors"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar cambios
        </button>
      </div>
    </div>
  );
}
