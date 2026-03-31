-- =====================
-- 013: Período de prueba gratuito
-- =====================

-- Agrega columna trial_ends_at a tenants
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
