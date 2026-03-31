-- Agregar campos de facturación a tenants
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS last_paid_at   timestamptz,
  ADD COLUMN IF NOT EXISTS next_payment_at timestamptz;
