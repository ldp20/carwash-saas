-- =====================
-- 011: Actualización de precios de planes (PYG)
-- Básico: Gs. 350.000 | Pro: Gs. 750.000 | Enterprise: Gs. 1.500.000
-- =====================

UPDATE plans SET price_monthly = 350000  WHERE name = 'basico';
UPDATE plans SET price_monthly = 750000  WHERE name = 'pro';
UPDATE plans SET price_monthly = 1500000 WHERE name = 'enterprise';
