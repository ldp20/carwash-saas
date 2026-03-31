-- Tenants (customers of the SaaS)
CREATE TABLE IF NOT EXISTS tenants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL,
  phone         TEXT,
  plan_id       UUID NOT NULL REFERENCES plans(id),
  status        TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('active', 'suspended', 'trial', 'cancelled')),
  trial_ends_at TIMESTAMPTZ,
  max_branches  INT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Module overrides per tenant
CREATE TABLE IF NOT EXISTS tenant_modules (
  tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  module_id  UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  enabled    BOOLEAN NOT NULL DEFAULT true,
  overridden BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (tenant_id, module_id)
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tenants_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_modules ENABLE ROW LEVEL SECURITY;

-- SaaS admin helper function
CREATE OR REPLACE FUNCTION is_saas_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND is_saas_admin = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Tenants: only saas admins can manage
CREATE POLICY "saas_admin_all_tenants" ON tenants
  FOR ALL USING (is_saas_admin());

-- Tenant modules: saas admin full access
CREATE POLICY "saas_admin_all_tenant_modules" ON tenant_modules
  FOR ALL USING (is_saas_admin());

-- NOTE: policies that reference tenant_users are defined in 003_users_profiles.sql
-- after that table is created.
