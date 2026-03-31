"use client";

import { CheckCircle2, XCircle, Clock, RefreshCw, AlertCircle, Receipt } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type PaymentRecord = {
  id: string;
  status: string;
  amount: number | null;
  created_at: string;
  processed_at: string | null;
  metadata: Record<string, string> | null;
  plans: { label: string } | null;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  approved:   { label: "Aprobado",   color: "bg-green-100 text-green-700",   icon: CheckCircle2 },
  pending:    { label: "Pendiente",  color: "bg-yellow-100 text-yellow-700", icon: Clock        },
  processing: { label: "Procesando", color: "bg-blue-100 text-blue-700",     icon: RefreshCw    },
  rejected:   { label: "Rechazado",  color: "bg-red-100 text-red-700",       icon: XCircle      },
  cancelled:  { label: "Cancelado",  color: "bg-gray-100 text-gray-600",     icon: XCircle      },
  expired:    { label: "Expirado",   color: "bg-gray-100 text-gray-500",     icon: AlertCircle  },
};

export default function PaymentHistory({ payments }: { payments: PaymentRecord[] }) {
  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
        <Receipt className="w-4 h-4 text-gray-500" />
        <h2 className="font-semibold text-gray-900 text-sm">Historial de pagos</h2>
      </div>

      {payments.length === 0 ? (
        <div className="py-12 text-center text-gray-400">
          <Receipt className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Todavía no hay pagos registrados</p>
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr className="text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-5 py-3 text-left">Concepto</th>
              <th className="px-5 py-3 text-right">Monto</th>
              <th className="px-5 py-3 text-center">Estado</th>
              <th className="px-5 py-3 text-left">Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {payments.map((p) => {
              const cfg      = STATUS_CONFIG[p.status] ?? STATUS_CONFIG["pending"];
              const Icon     = cfg.icon;
              const meta     = p.metadata as Record<string, string> | null;
              const isPlanChange = meta?.type === "plan_change";
              const planLabel = (p.plans as unknown as { label: string } | null)?.label ?? "—";

              return (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-800">
                      {isPlanChange ? `Cambio de plan — ${planLabel}` : `Suscripción — ${planLabel}`}
                    </p>
                    {p.processed_at && (
                      <p className="text-xs text-gray-400">
                        Procesado{" "}
                        {formatDistanceToNow(new Date(p.processed_at), { addSuffix: true, locale: es })}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-gray-900">
                    {p.amount ? fmt(p.amount) : "—"}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-400 text-xs">
                    {formatDistanceToNow(new Date(p.created_at), { addSuffix: true, locale: es })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
