-- =====================
-- SEED: Plans
-- =====================
INSERT INTO plans (id, name, label, description, price_monthly) VALUES
  ('11111111-0000-0000-0000-000000000001', 'basico',     'Básico',     'Ideal para lavaderos pequeños. Incluye gestión de servicios, caja y clientes.',                          350000),
  ('11111111-0000-0000-0000-000000000002', 'pro',        'Pro',        'Para negocios en crecimiento. Agrega agenda de citas, empleados y reportes.',                             750000),
  ('11111111-0000-0000-0000-000000000003', 'enterprise', 'Enterprise', 'Para cadenas de lavado. Incluye gestión de inventario, sucursales ilimitadas y todas las funciones.',   1500000)
ON CONFLICT (name) DO NOTHING;

-- =====================
-- SEED: Modules
-- =====================
INSERT INTO modules (id, key, label, description, icon, sort_order) VALUES
  ('22222222-0000-0000-0000-000000000001', 'dashboard',  'Dashboard',  'Resumen de KPIs y actividad reciente.',            'LayoutDashboard', 1),
  ('22222222-0000-0000-0000-000000000002', 'servicios',  'Servicios',  'Gestión de servicios, precios y combos.',          'Sparkles',        2),
  ('22222222-0000-0000-0000-000000000003', 'caja',       'Caja / POS', 'Punto de venta, tickets y cierre de caja.',        'CreditCard',      3),
  ('22222222-0000-0000-0000-000000000004', 'clientes',   'Clientes',   'Base de datos de clientes y fidelidad.',           'Users',           4),
  ('22222222-0000-0000-0000-000000000005', 'agenda',     'Agenda',     'Reservas, citas y calendario de turnos.',          'Calendar',        5),
  ('22222222-0000-0000-0000-000000000006', 'empleados',  'Empleados',  'Gestión de empleados y horarios.',                 'UserCheck',       6),
  ('22222222-0000-0000-0000-000000000007', 'reportes',   'Reportes',   'Reportes de ventas y exportación.',                'BarChart3',       7),
  ('22222222-0000-0000-0000-000000000008', 'inventario', 'Inventario', 'Control de stock y movimientos de productos.',     'Package',         8),
  ('22222222-0000-0000-0000-000000000009', 'sucursales', 'Sucursales', 'Gestión de múltiples sucursales.',                 'Building2',       9)
ON CONFLICT (key) DO NOTHING;

-- Módulo notificaciones
INSERT INTO modules (id, key, label, description, icon, sort_order) VALUES
  ('22222222-0000-0000-0000-000000000010', 'notificaciones', 'Notificaciones', 'Avisos al cliente cuando su auto está listo por WhatsApp, email o SMS.', 'Bell', 10)
ON CONFLICT (key) DO NOTHING;

-- Módulo contabilidad
INSERT INTO modules (id, key, label, description, icon, sort_order) VALUES
  ('22222222-0000-0000-0000-000000000011', 'contabilidad', 'Contabilidad', 'Proveedores, órdenes de compra, pagos y balance financiero.', 'BookOpen', 11)
ON CONFLICT (key) DO NOTHING;

-- =====================
-- SEED: Plan → Modules mapping
-- =====================

-- Básico: dashboard, servicios, caja, clientes
INSERT INTO plan_modules (plan_id, module_id) VALUES
  ('11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001'),
  ('11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000002'),
  ('11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000003'),
  ('11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000004')
ON CONFLICT DO NOTHING;

-- Pro: everything in Básico + agenda, empleados, reportes
INSERT INTO plan_modules (plan_id, module_id) VALUES
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000003'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000004'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000005'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000006'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000007')
ON CONFLICT DO NOTHING;

-- Enterprise: all modules
INSERT INTO plan_modules (plan_id, module_id) VALUES
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000001'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000002'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000003'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000004'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000005'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000006'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000007'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000008'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000009'),
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000010')
ON CONFLICT DO NOTHING;

-- Pro: agrega notificaciones + contabilidad
INSERT INTO plan_modules (plan_id, module_id) VALUES
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000010'),
  ('11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000011')
ON CONFLICT DO NOTHING;

-- Enterprise: agrega contabilidad
INSERT INTO plan_modules (plan_id, module_id) VALUES
  ('11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000011')
ON CONFLICT DO NOTHING;
