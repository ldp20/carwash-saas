import { createClient } from "@/lib/supabase/server";
import { getNotificationSettings, getNotificationLogs } from "@/actions/notifications";
import { Bell } from "lucide-react";
import NotificationChannelCard from "./_components/NotificationChannelCard";
import NotificationLogsTable from "./_components/NotificationLogsTable";

export default async function NotificacionesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .single();

  if (!tenant) return <div>Tenant no encontrado</div>;

  const [settings, logs] = await Promise.all([
    getNotificationSettings(tenant.id),
    getNotificationLogs(tenant.id, 20),
  ]);

  const channels = ["whatsapp", "email", "sms"] as const;

  return (
    <div className="p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Bell className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notificaciones</h1>
          <p className="text-sm text-gray-500">
            Avisá al cliente cuando su auto está listo por WhatsApp, email o SMS
          </p>
        </div>
      </div>

      {/* Variables disponibles */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-blue-800 mb-1">Variables del mensaje:</p>
        <div className="flex flex-wrap gap-2">
          {["{nombre}", "{patente}", "{total}", "{servicios}"].map((v) => (
            <code
              key={v}
              className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-mono"
            >
              {v}
            </code>
          ))}
        </div>
        <p className="text-xs text-blue-600 mt-2">
          Estas variables se reemplazan automáticamente con los datos del ticket al enviar la notificación.
        </p>
      </div>

      {/* Channel cards */}
      <div className="space-y-4 mb-8">
        {channels.map((channel) => {
          const existing = settings.find((s) => s.channel === channel);
          return (
            <NotificationChannelCard
              key={channel}
              tenantId={tenant.id}
              channel={channel}
              initialData={
                existing ?? {
                  tenant_id: tenant.id,
                  channel,
                  enabled: false,
                  auto_send: false,
                  api_key: null,
                  api_secret: null,
                  from_value: null,
                  template:
                    "Hola {nombre}, tu auto ({patente}) ya está listo 🚗 Total: ${total}. ¡Gracias por elegirnos!",
                }
              }
            />
          );
        })}
      </div>

      {/* Logs */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Últimas notificaciones</h2>
        <NotificationLogsTable logs={logs} />
      </div>
    </div>
  );
}
