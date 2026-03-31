-- =====================
-- 012: Comisiones de empleados
-- =====================

-- Regla de comisión por empleado (una por empleado)
CREATE TABLE IF NOT EXISTS employee_commissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  employee_id  UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  type         TEXT NOT NULL DEFAULT 'percentage' CHECK (type IN ('percentage', 'fixed')),
  value        NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(employee_id)
);

-- Liquidaciones de comisiones (cierres de período)
CREATE TABLE IF NOT EXISTS commission_settlements (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  employee_id      UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  period_start     DATE NOT NULL,
  period_end       DATE NOT NULL,
  ticket_count     INT NOT NULL DEFAULT 0,
  total_sales      NUMERIC(10,2) NOT NULL DEFAULT 0,
  commission_type  TEXT NOT NULL DEFAULT 'percentage',
  commission_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  paid_at          TIMESTAMPTZ,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(employee_id, period_start, period_end)
);

-- RLS
ALTER TABLE employee_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_settlements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members can manage employee_commissions"
  ON employee_commissions FOR ALL
  USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members can manage commission_settlements"
  ON commission_settlements FOR ALL
  USING (belongs_to_tenant(tenant_id));
