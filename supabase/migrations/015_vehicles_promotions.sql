-- =====================
-- 015: Vehículos de clientes + Módulo de promociones
-- =====================

-- Vehículos registrados por cliente
CREATE TABLE IF NOT EXISTS customer_vehicles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  license_plate   TEXT NOT NULL,
  vehicle_type_id UUID REFERENCES vehicle_types(id),
  brand           TEXT,
  model           TEXT,
  color           TEXT,
  year            INT,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE customer_vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant members manage customer_vehicles"
  ON customer_vehicles FOR ALL USING (belongs_to_tenant(tenant_id));

-- Promociones
CREATE TABLE IF NOT EXISTS promotions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  description    TEXT,
  discount_type  TEXT NOT NULL DEFAULT 'percentage'
                   CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  min_amount     NUMERIC(10,2),
  valid_from     DATE,
  valid_to       DATE,
  is_active      BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant members manage promotions"
  ON promotions FOR ALL USING (belongs_to_tenant(tenant_id));

-- Log de envíos de promociones
CREATE TABLE IF NOT EXISTS promotion_sends (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  customer_id  UUID REFERENCES customers(id) ON DELETE SET NULL,
  channel      TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms')),
  recipient    TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed')),
  sent_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE promotion_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant members manage promotion_sends"
  ON promotion_sends FOR ALL USING (belongs_to_tenant(tenant_id));
