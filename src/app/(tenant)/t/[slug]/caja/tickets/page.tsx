import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TicketsPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: tu } = await supabase
    .from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, ticket_number, total, payment_method, payment_status, created_at, vehicle_types(name), invoice_number, invoice_cdc, invoice_status")
    .eq("tenant_id", tu.tenant_id)
    .order("created_at", { ascending: false })
    .limit(50);

  const STATUS_COLORS: Record<string, string> = {
    paid: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
    <ModuleGuard moduleKey="caja">
      <div className="p-8">
        <Link href={`/t/${params.slug}/caja`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft className="w-4 h-4" /> Volver a Caja
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Historial de tickets</h1>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Ticket</th>
                <th className="px-6 py-3 text-left">Vehículo</th>
                <th className="px-6 py-3 text-left">Método</th>
                <th className="px-6 py-3 text-left">Estado</th>
                <th className="px-6 py-3 text-left">Factura</th>
                <th className="px-6 py-3 text-left">Fecha</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tickets?.map((t) => {
                const vt = t.vehicle_types as unknown as { name: string } | null;
                const invoiceStatus = (t as { invoice_status?: string }).invoice_status ?? "none";
                const invoiceCdc    = (t as { invoice_cdc?: string }).invoice_cdc;
                const invoiceNumber = (t as { invoice_number?: string }).invoice_number;
                return (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{t.ticket_number}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{vt?.name ?? "-"}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 capitalize">{t.payment_method}</td>
                    <td className="px-6 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[t.payment_status] ?? ""}`}>
                        {t.payment_status === "paid" ? "Pagado" : t.payment_status === "pending" ? "Pendiente" : "Cancelado"}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {invoiceStatus === "approved" && invoiceCdc ? (
                        <a
                          href={`/api/sifen/kude/${invoiceCdc}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                          title={invoiceNumber ?? ""}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {invoiceNumber ?? "KuDE"}
                        </a>
                      ) : invoiceStatus === "error" ? (
                        <span className="text-xs text-red-500 font-medium">Error</span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-400">
                      {new Date(t.created_at).toLocaleDateString("es-PY")}
                    </td>
                    <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">
                      Gs. {Math.round(t.total).toLocaleString("es-PY")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
