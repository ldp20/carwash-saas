-- =====================
-- 010: Invitaciones de usuarios
-- =====================

CREATE TABLE IF NOT EXISTS user_invitations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email       text NOT NULL,
  role        text NOT NULL DEFAULT 'employee' CHECK (role IN ('admin','employee','cashier')),
  token       text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  invited_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_at timestamptz,
  expires_at  timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at  timestamptz DEFAULT now(),
  UNIQUE (tenant_id, email)
);

ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;

-- Los miembros del tenant pueden ver y gestionar invitaciones
CREATE POLICY "tenant members manage invitations"
  ON user_invitations FOR ALL
  USING (belongs_to_tenant(tenant_id));
