-- =====================
-- 007: Contabilidad — Proveedores, Compras, Pagos, Asientos
-- =====================

-- ─── Proveedores ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS suppliers (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name        text NOT NULL,
  tax_id      text,           -- CUIT / RUT / RFC
  phone       text,
  email       text,
  address     text,
  notes       text,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz DEFAULT now()
);

-- ─── Órdenes de compra ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS purchase_orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  supplier_id     uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  order_number    text NOT NULL,
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'received', 'partial', 'cancelled')),
  total_amount    numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount     numeric(12,2) NOT NULL DEFAULT 0,
  notes           text,
  expected_date   date,
  received_at     timestamptz,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now(),
  UNIQUE (tenant_id, order_number)
);

-- ─── Ítems de la orden de compra ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS purchase_order_items (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id   uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id          uuid REFERENCES products(id) ON DELETE SET NULL,
  description         text NOT NULL,
  quantity            numeric(10,2) NOT NULL CHECK (quantity > 0),
  unit_cost           numeric(12,2) NOT NULL CHECK (unit_cost >= 0),
  created_at          timestamptz DEFAULT now()
);

-- ─── Pagos a proveedores ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS supplier_payments (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  purchase_order_id   uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  supplier_id         uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  amount              numeric(12,2) NOT NULL CHECK (amount > 0),
  payment_method      text NOT NULL DEFAULT 'cash'
                        CHECK (payment_method IN ('cash', 'card', 'transfer', 'check')),
  notes               text,
  paid_at             timestamptz DEFAULT now()
);

-- ─── Asientos contables manuales ─────────────────────────────────────────────
-- Permite registrar ingresos y egresos que no vienen de tickets ni compras
CREATE TABLE IF NOT EXISTS accounting_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN ('income', 'expense')),
  category        text NOT NULL DEFAULT 'otros',
  amount          numeric(12,2) NOT NULL CHECK (amount > 0),
  description     text NOT NULL,
  reference_id    uuid,
  reference_type  text CHECK (reference_type IS NULL OR reference_type IN ('ticket', 'purchase_order', 'supplier_payment')),
  entry_date      date NOT NULL DEFAULT CURRENT_DATE,
  created_at      timestamptz DEFAULT now()
);

-- ─── Trigger: recalcular paid_amount en purchase_orders ──────────────────────
CREATE OR REPLACE FUNCTION update_purchase_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE purchase_orders
    SET paid_amount = (
      SELECT COALESCE(SUM(amount), 0)
      FROM supplier_payments
      WHERE purchase_order_id = NEW.purchase_order_id
    ),
    updated_at = now()
    WHERE id = NEW.purchase_order_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE purchase_orders
    SET paid_amount = (
      SELECT COALESCE(SUM(amount), 0)
      FROM supplier_payments
      WHERE purchase_order_id = OLD.purchase_order_id
    ),
    updated_at = now()
    WHERE id = OLD.purchase_order_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_supplier_payment_paid_amount
  AFTER INSERT OR DELETE ON supplier_payments
  FOR EACH ROW EXECUTE FUNCTION update_purchase_order_paid_amount();

-- ─── Row Level Security ───────────────────────────────────────────────────────
ALTER TABLE suppliers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_payments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_entries   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant members manage suppliers"
  ON suppliers FOR ALL USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members manage purchase_orders"
  ON purchase_orders FOR ALL USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members manage purchase_order_items"
  ON purchase_order_items FOR ALL USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members manage supplier_payments"
  ON supplier_payments FOR ALL USING (belongs_to_tenant(tenant_id));

CREATE POLICY "tenant members manage accounting_entries"
  ON accounting_entries FOR ALL USING (belongs_to_tenant(tenant_id));
