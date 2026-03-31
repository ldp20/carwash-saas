-- Helper function: check if current user belongs to a tenant
CREATE OR REPLACE FUNCTION belongs_to_tenant(p_tenant_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM tenant_users
    WHERE user_id = auth.uid()
      AND tenant_id = p_tenant_id
      AND is_active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: check if user has a specific role in tenant
CREATE OR REPLACE FUNCTION has_tenant_role(p_tenant_id UUID, p_roles TEXT[])
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM tenant_users
    WHERE user_id = auth.uid()
      AND tenant_id = p_tenant_id
      AND role = ANY(p_roles)
      AND is_active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS on all tenant data tables
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE combos ENABLE ROW LEVEL SECURITY;
ALTER TABLE combo_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;

-- =====================
-- BRANCHES
-- =====================
CREATE POLICY "branches_select" ON branches FOR SELECT USING (belongs_to_tenant(tenant_id) OR is_saas_admin());
CREATE POLICY "branches_insert" ON branches FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id) OR is_saas_admin());
CREATE POLICY "branches_update" ON branches FOR UPDATE USING (belongs_to_tenant(tenant_id) OR is_saas_admin());
CREATE POLICY "branches_delete" ON branches FOR DELETE USING (is_saas_admin() OR has_tenant_role(tenant_id, ARRAY['owner','admin']));

-- =====================
-- VEHICLE TYPES
-- =====================
CREATE POLICY "vehicle_types_select" ON vehicle_types FOR SELECT USING (belongs_to_tenant(tenant_id) OR is_saas_admin());
CREATE POLICY "vehicle_types_insert" ON vehicle_types FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "vehicle_types_update" ON vehicle_types FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "vehicle_types_delete" ON vehicle_types FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

-- =====================
-- SERVICES & PRICES
-- =====================
CREATE POLICY "services_select" ON services FOR SELECT USING (belongs_to_tenant(tenant_id) OR is_saas_admin());
CREATE POLICY "services_insert" ON services FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "services_update" ON services FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "services_delete" ON services FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "service_prices_select" ON service_prices FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "service_prices_insert" ON service_prices FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "service_prices_update" ON service_prices FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "service_prices_delete" ON service_prices FOR DELETE USING (belongs_to_tenant(tenant_id));

-- =====================
-- COMBOS
-- =====================
CREATE POLICY "combos_select" ON combos FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "combos_insert" ON combos FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "combos_update" ON combos FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "combos_delete" ON combos FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "combo_services_select" ON combo_services
  FOR SELECT USING (EXISTS (SELECT 1 FROM combos c WHERE c.id = combo_id AND belongs_to_tenant(c.tenant_id)));
CREATE POLICY "combo_services_insert" ON combo_services
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM combos c WHERE c.id = combo_id AND belongs_to_tenant(c.tenant_id)));
CREATE POLICY "combo_services_delete" ON combo_services
  FOR DELETE USING (EXISTS (SELECT 1 FROM combos c WHERE c.id = combo_id AND belongs_to_tenant(c.tenant_id)));

-- =====================
-- CUSTOMERS
-- =====================
CREATE POLICY "customers_select" ON customers FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "customers_insert" ON customers FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "customers_update" ON customers FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "customers_delete" ON customers FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "loyalty_select" ON loyalty_transactions FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "loyalty_insert" ON loyalty_transactions FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));

-- =====================
-- EMPLOYEES & SCHEDULES
-- =====================
CREATE POLICY "employees_select" ON employees FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "employees_insert" ON employees FOR INSERT WITH CHECK (has_tenant_role(tenant_id, ARRAY['owner','admin']));
CREATE POLICY "employees_update" ON employees FOR UPDATE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));
CREATE POLICY "employees_delete" ON employees FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "schedules_select" ON schedules FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "schedules_insert" ON schedules FOR INSERT WITH CHECK (has_tenant_role(tenant_id, ARRAY['owner','admin']));
CREATE POLICY "schedules_update" ON schedules FOR UPDATE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));
CREATE POLICY "schedules_delete" ON schedules FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

-- =====================
-- APPOINTMENTS
-- =====================
CREATE POLICY "appointments_select" ON appointments FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "appointments_insert" ON appointments FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "appointments_update" ON appointments FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "appointments_delete" ON appointments FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

-- =====================
-- TICKETS & ITEMS
-- =====================
CREATE POLICY "tickets_select" ON tickets FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "tickets_insert" ON tickets FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "tickets_update" ON tickets FOR UPDATE USING (has_tenant_role(tenant_id, ARRAY['owner','admin','cashier']));
CREATE POLICY "tickets_delete" ON tickets FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "ticket_items_select" ON ticket_items FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "ticket_items_insert" ON ticket_items FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "ticket_items_delete" ON ticket_items FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

-- =====================
-- CASH REGISTERS
-- =====================
CREATE POLICY "cash_registers_select" ON cash_registers FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "cash_registers_insert" ON cash_registers FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "cash_registers_update" ON cash_registers FOR UPDATE USING (belongs_to_tenant(tenant_id));

-- =====================
-- INVENTORY
-- =====================
CREATE POLICY "products_select" ON products FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "products_insert" ON products FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
CREATE POLICY "products_update" ON products FOR UPDATE USING (belongs_to_tenant(tenant_id));
CREATE POLICY "products_delete" ON products FOR DELETE USING (has_tenant_role(tenant_id, ARRAY['owner','admin']));

CREATE POLICY "inventory_movements_select" ON inventory_movements FOR SELECT USING (belongs_to_tenant(tenant_id));
CREATE POLICY "inventory_movements_insert" ON inventory_movements FOR INSERT WITH CHECK (belongs_to_tenant(tenant_id));
