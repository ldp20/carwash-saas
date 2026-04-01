-- =====================
-- 014: Configuración fiscal por tenant
-- =====================

CREATE TABLE IF NOT EXISTS fiscal_config (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  razon_social          TEXT,
  ruc                   TEXT,
  direccion             TEXT,
  telefono              TEXT,
  email                 TEXT,
  timbrado              TEXT,
  fecha_inicio_timbrado DATE,
  fecha_fin_timbrado    DATE,
  establecimiento       TEXT NOT NULL DEFAULT '001',
  punto_expedicion      TEXT NOT NULL DEFAULT '001',
  numero_desde          INT NOT NULL DEFAULT 1,
  numero_hasta          INT NOT NULL DEFAULT 999999,
  numero_actual         INT NOT NULL DEFAULT 1,
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE fiscal_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members manage fiscal_config"
  ON fiscal_config FOR ALL
  USING (belongs_to_tenant(tenant_id));
