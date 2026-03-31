-- User profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT,
  avatar_url    TEXT,
  phone         TEXT,
  is_saas_admin BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Tenant users: maps auth users to tenants with roles
CREATE TABLE IF NOT EXISTS tenant_users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('owner', 'admin', 'employee', 'cashier')),
  branch_id  UUID,
  is_active  BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id, user_id)
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_users ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update their own
CREATE POLICY "own_profile_read" ON profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "own_profile_update" ON profiles FOR UPDATE USING (id = auth.uid());

-- Profiles: saas admin reads all
CREATE POLICY "saas_admin_read_profiles" ON profiles FOR SELECT USING (is_saas_admin());

-- Tenant users: saas admin full access
CREATE POLICY "saas_admin_all_tenant_users" ON tenant_users FOR ALL USING (is_saas_admin());

-- Tenant users: members can read their own tenant's users
CREATE POLICY "tenant_members_read_users" ON tenant_users
  FOR SELECT USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users tu2
      WHERE tu2.user_id = auth.uid() AND tu2.is_active = true
    )
  );

-- Tenants: members can read their own tenant (defined here because tenant_users exists now)
CREATE POLICY "tenant_members_read" ON tenants
  FOR SELECT USING (
    id IN (
      SELECT tenant_id FROM tenant_users WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Tenant modules: members can read their tenant's modules
CREATE POLICY "tenant_members_read_modules" ON tenant_modules
  FOR SELECT USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Helper: get current user's tenant_id for a given slug
CREATE OR REPLACE FUNCTION get_tenant_id_for_user(p_user_id UUID)
RETURNS UUID AS $$
  SELECT tenant_id FROM tenant_users
  WHERE user_id = p_user_id AND is_active = true
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;
