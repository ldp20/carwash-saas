import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Plus, Calendar } from "lucide-react";

export default async function AgendaPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*, customers(full_name), vehicle_types(name)")
    .eq("tenant_id", tu.tenant_id)
    .gte("scheduled_at", today.toISOString())
    .order("scheduled_at");

  const STATUS_LABELS: Record<string, string> = {
    pending: "Pendiente", confirmed: "Confirmado", in_progress: "En curso", done: "Listo", cancelled: "Cancelado",
  };
  const STATUS_COLORS: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700", confirmed: "bg-blue-100 text-blue-700",
    in_progress: "bg-purple-100 text-purple-700", done: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-500",
  };

  return (
    <ModuleGuard moduleKey="agenda">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Calendar className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
          </div>
          <Link href={`/t/${params.slug}/agenda/nueva`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
            <Plus className="w-4 h-4" /> Nueva cita
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-900">
            Citas de hoy y próximas ({appointments?.length ?? 0})
          </div>
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Hora</th>
                <th className="px-6 py-3 text-left">Cliente</th>
                <th className="px-6 py-3 text-left">Vehículo</th>
                <th className="px-6 py-3 text-left">Patente</th>
                <th className="px-6 py-3 text-left">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {appointments?.map((a) => {
                const customer = a.customers as unknown as { full_name: string } | null;
                const vt = a.vehicle_types as unknown as { name: string } | null;
                return (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">
                      {new Date(a.scheduled_at).toLocaleTimeString("es-PY", { hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700">{customer?.full_name ?? "-"}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{vt?.name ?? "-"}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{a.license_plate ?? "-"}</td>
                    <td className="px-6 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[a.status] ?? ""}`}>
                        {STATUS_LABELS[a.status] ?? a.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {(!appointments || appointments.length === 0) && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400 text-sm">No hay citas programadas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleGuard>
  );
}
