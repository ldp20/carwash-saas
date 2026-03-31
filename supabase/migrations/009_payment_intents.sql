-- =====================
-- 009: Payment Intents para registro con Bancard vPOS
-- =====================

CREATE TABLE IF NOT EXISTS payment_intents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_process_id     bigint NOT NULL UNIQUE,        -- ID entero para Bancard
  bancard_process_id  text,                           -- process_id devuelto por Bancard (hash)
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'processing', 'approved', 'rejected', 'cancelled', 'expired')),
  plan_id             uuid NOT NULL REFERENCES plans(id),
  business_name       text NOT NULL,
  owner_name          text NOT NULL,
  email               text NOT NULL,
  phone               text,
  encrypted_password  text NOT NULL,                  -- AES-256-GCM encriptado
  amount              numeric(12,0) NOT NULL,          -- Guaraníes, sin decimales
  tenant_id           uuid REFERENCES tenants(id),    -- se llena después del pago
  metadata            jsonb,                           -- respuesta de Bancard
  created_at          timestamptz DEFAULT now(),
  processed_at        timestamptz,
  expires_at          timestamptz DEFAULT now() + interval '2 hours'
);

-- Solo el service role puede acceder (sin RLS permisiva — admin client bypasea)
ALTER TABLE payment_intents ENABLE ROW LEVEL SECURITY;
