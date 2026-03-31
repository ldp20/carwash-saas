/**
 * Tipos y constantes del módulo de notificaciones.
 * Separados de actions/notifications.ts porque "use server" solo permite exportar funciones async.
 */

export type NotificationChannel = "whatsapp" | "email" | "sms";

export type NotificationSetting = {
  id?: string;
  tenant_id: string;
  channel: NotificationChannel;
  enabled: boolean;
  auto_send: boolean;
  api_key: string | null;
  api_secret: string | null;
  from_value: string | null;
  template: string;
};

export const DEFAULT_TEMPLATE =
  "Hola {nombre}, tu auto ({patente}) ya está listo 🚗 Total: ${total}. ¡Gracias por elegirnos!";

export const CHANNEL_INFO: Record<
  NotificationChannel,
  {
    label: string;
    icon: string;
    placeholder_from: string;
    placeholder_key: string;
    needs_secret: boolean;
  }
> = {
  whatsapp: {
    label: "WhatsApp",
    icon: "💬",
    placeholder_from: "whatsapp:+14155238886",
    placeholder_key: "Twilio Account SID (ACxxxx...)",
    needs_secret: true,
  },
  sms: {
    label: "SMS",
    icon: "📱",
    placeholder_from: "+595 9xx xxxxxx",
    placeholder_key: "Twilio Account SID (ACxxxx...)",
    needs_secret: true,
  },
  email: {
    label: "Email",
    icon: "✉️",
    placeholder_from: "lavadero@tudominio.com",
    placeholder_key: "Resend API Key (re_xxxx...)",
    needs_secret: false,
  },
};
