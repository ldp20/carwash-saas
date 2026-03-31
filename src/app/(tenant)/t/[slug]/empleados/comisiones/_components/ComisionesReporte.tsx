"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ChevronLeft, ChevronRight, Check, Loader2, ClipboardList, Banknote } from "lucide-react";
import Link from "next/link";
import { settleCommission, markSettlementPaid } from "@/actions/comisiones";
import type { CommissionReportRow } from "@/actions/comisiones";

const MONTHS = [
  "Enero","Febrero","Marzo","Abril","Mayo","Junio",
  "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"
];

const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

interface Props {
  report: CommissionReportRow[];
  tenantId: string;
  slug: string;
  month: number;
  year: number;
}

export default function ComisionesReporte({ report, tenantId, slug, month, year }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  function navigatePeriod(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    router.push(`/t/${slug}/empleados/comisiones?month=${m}&year=${y}`);
  }

  async function handleSettle(row: CommissionReportRow) {
    setLoadingId(row.employee_id + "-settle");
    startTransition(async () => {
      const result = await settleCommission(row, tenantId, month, year);
      setLoadingId(null);
      if (result.error) {
        toast.error(`Error: ${result.error}`);
      } else {
        toast.success(`Comisión de ${row.full_name} registrada`);
        router.refresh();
      }
    });
  }

  async function handleMarkPaid(settlementId: string, name: string) {
    setLoadingId(settlementId + "-pay");
    startTransition(async () => {
      const result = await markSettlementPaid(settlementId);
      setLoadingId(null);
      if (result.error) {
        toast.error(`Error: ${result.error}`);
      } else {
        toast.success(`Pago de ${name} registrado ✓`);
        router.refresh();
      }
    });
  }

  const totalCommissions = report.reduce((sum, r) => sum + r.total_commission, 0);
  const totalSales = report.reduce((sum, r) => sum + r.total_sales, 0);

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          href={`/t/${slug}/empleados`}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Banknote className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Liquidación de comisiones</h1>
          <p className="text-sm text-gray-500">Resumen de comisiones por período</p>
        </div>
      </div>

      {/* Period navigator */}
      <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-5 py-4 mb-6">
        <button
          onClick={() => navigatePeriod(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">{MONTHS[month - 1]} {year}</p>
          <p className="text-xs text-gray-400">Período de liquidación</p>
        </div>
        <button
          onClick={() => navigatePeriod(1)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Ventas del período</p>
          <p className="text-xl font-bold text-gray-900">{fmt(totalSales)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Total a pagar</p>
          <p className="text-xl font-bold text-primary">{fmt(totalCommissions)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Empleados activos</p>
          <p className="text-xl font-bold text-gray-900">{report.length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
          <ClipboardList className="w-4 h-4 text-gray-500" />
          <h2 className="font-semibold text-gray-900 text-sm">Detalle por empleado</h2>
        </div>

        {report.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <p className="text-sm">No hay empleados activos para este período</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-5 py-3 text-left">Empleado</th>
                <th className="px-5 py-3 text-center">Tickets</th>
                <th className="px-5 py-3 text-right">Ventas</th>
                <th className="px-5 py-3 text-center">Comisión</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-center">Estado</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {report.map((row) => {
                const isSettling = loadingId === row.employee_id + "-settle";
                const isPaying = loadingId === row.settlement_id + "-pay";

                return (
                  <tr key={row.employee_id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">{row.full_name}</p>
                      <p className="text-xs text-gray-400 capitalize">{row.role}</p>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className="text-gray-700 font-medium">{row.ticket_count}</span>
                    </td>
                    <td className="px-5 py-4 text-right text-gray-700">
                      {fmt(row.total_sales)}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {row.commission_type ? (
                        <span className="inline-flex items-center bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full text-xs font-medium">
                          {row.commission_type === "percentage"
                            ? `${row.commission_value}%`
                            : `${fmt(row.commission_value)}/ticket`}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">Sin comisión</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-gray-900">
                      {row.total_commission > 0 ? fmt(row.total_commission) : "—"}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {row.settlement_status === "paid" ? (
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-xs font-medium">
                          <Check className="w-3 h-3" /> Pagado
                        </span>
                      ) : row.settlement_status === "pending" ? (
                        <span className="inline-flex items-center bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full text-xs font-medium">
                          Pendiente
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {row.total_commission > 0 && (
                        <>
                          {!row.settlement_status && (
                            <button
                              onClick={() => handleSettle(row)}
                              disabled={isSettling || isPending}
                              className="flex items-center gap-1.5 text-xs border border-gray-200 text-gray-600 hover:border-primary hover:text-primary px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {isSettling ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ClipboardList className="w-3.5 h-3.5" />
                              )}
                              Liquidar
                            </button>
                          )}
                          {row.settlement_status === "pending" && row.settlement_id && (
                            <button
                              onClick={() => handleMarkPaid(row.settlement_id!, row.full_name)}
                              disabled={isPaying || isPending}
                              className="flex items-center gap-1.5 text-xs bg-green-600 text-white hover:bg-green-700 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {isPaying ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Banknote className="w-3.5 h-3.5" />
                              )}
                              Marcar pagado
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-gray-400 mt-3 text-center">
        Solo se cuentan tickets con estado &quot;Pagado&quot; que tengan empleado asignado en la caja.
      </p>
    </div>
  );
}
