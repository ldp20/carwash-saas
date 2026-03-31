-- =====================
-- 006: Notification Settings & Logs
-- =====================

-- Configuración de notificaciones por tenant y canal
CREATE TABLE IF NOT EXISTS notification_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  channel     text NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms')),
  enabled     boolean NOT NULL DEFAULT false,
  auto_send   boolean NOT NULL DEFAULT false,
  api_key     text,        -- Twilio Account SID o Resend API Key
  api_secret  text,        -- Twilio Auth Token (solo para Twilio)
  from_value  text,        -- Número origen (whatsapp/sms) o email origen
  template    text NOT NULL DEFAULT 'Hola {nombre}, tu auto ({patente}) ya está listo 🚗 Total: ${total}',
  created_at  timestamptz DEFAULT now(),
  UNIQUE (tenant_id, channel)
);

-- Log de notificaciones enviadas
CREATE TABLE IF NOT EXISTS notification_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ticket_id   uuid REFERENCES tickets(id) ON DELETE SET NULL,
  channel     text NOT NULL,
  recipient   text NOT NULL,   -- Número de teléfono o email del destinatario
  message     text,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_msg   text,
  sent_at     timestamptz DEFAULT now()
);

-- =====================
-- Row Level Security
-- =====================

ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members manage notification settings"
  ON notification_settings FOR ALL
  USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members manage notification logs"
  ON notification_logs FOR ALL
  USING (belongs_to_tenant(tenant_id));
