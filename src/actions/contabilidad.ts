"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getTenantId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase
    .from("tenant_users")
    .select("tenant_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();
  return tu?.tenant_id ?? null;
}

// ─── Proveedores ──────────────────────────────────────────────────────────────

export async function getSuppliers() {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return [];

  const { data } = await supabase
    .from("suppliers")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("is_active", true)
    .order("name");

  return data ?? [];
}

export async function createSupplier(formData: FormData) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  const { error } = await supabase.from("suppliers").insert({
    tenant_id: tenantId,
    name: formData.get("name") as string,
    tax_id: (formData.get("tax_id") as string) || null,
    phone: (formData.get("phone") as string) || null,
    email: (formData.get("email") as string) || null,
    address: (formData.get("address") as string) || null,
    notes: (formData.get("notes") as string) || null,
  });

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/contabilidad/proveedores", "page");
  return { success: true };
}

export async function updateSupplier(id: string, formData: FormData) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  const { error } = await supabase
    .from("suppliers")
    .update({
      name: formData.get("name") as string,
      tax_id: (formData.get("tax_id") as string) || null,
      phone: (formData.get("phone") as string) || null,
      email: (formData.get("email") as string) || null,
      address: (formData.get("address") as string) || null,
      notes: (formData.get("notes") as string) || null,
    })
    .eq("id", id)
    .eq("tenant_id", tenantId);

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/contabilidad/proveedores", "page");
  return { success: true };
}

export async function deactivateSupplier(id: string) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  const { error } = await supabase
    .from("suppliers")
    .update({ is_active: false })
    .eq("id", id)
    .eq("tenant_id", tenantId);

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/contabilidad/proveedores", "page");
  return { success: true };
}

// ─── Órdenes de compra ────────────────────────────────────────────────────────

export async function getPurchaseOrders() {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return [];

  const { data } = await supabase
    .from("purchase_orders")
    .select("*, suppliers(name)")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function getPurchaseOrder(id: string) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return null;

  const { data } = await supabase
    .from("purchase_orders")
    .select(`
      *,
      suppliers(id, name, phone, email),
      purchase_order_items(*, products(name, unit)),
      supplier_payments(*)
    `)
    .eq("id", id)
    .eq("tenant_id", tenantId)
    .single();

  return data;
}

export type PurchaseOrderItemInput = {
  product_id: string | null;
  description: string;
  quantity: number;
  unit_cost: number;
};

export async function createPurchaseOrder(data: {
  supplier_id: string | null;
  notes: string;
  expected_date: string;
  items: PurchaseOrderItemInput[];
}) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  if (!data.items || data.items.length === 0) return { error: "Agregá al menos un ítem" };

  // Generate order number
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const { count } = await supabase
    .from("purchase_orders")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", tenantId);

  const orderNumber = `OC-${today}-${String((count ?? 0) + 1).padStart(3, "0")}`;

  const totalAmount = data.items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);

  const { data: order, error: orderError } = await supabase
    .from("purchase_orders")
    .insert({
      tenant_id: tenantId,
      supplier_id: data.supplier_id || null,
      order_number: orderNumber,
      total_amount: totalAmount,
      notes: data.notes || null,
      expected_date: data.expected_date || null,
    })
    .select()
    .single();

  if (orderError || !order) return { error: orderError?.message ?? "Error al crear orden" };

  const { error: itemsError } = await supabase.from("purchase_order_items").insert(
    data.items.map((item) => ({
      purchase_order_id: order.id,
      tenant_id: tenantId,
      product_id: item.product_id || null,
      description: item.description,
      quantity: item.quantity,
      unit_cost: item.unit_cost,
    }))
  );

  if (itemsError) return { error: itemsError.message };

  revalidatePath("/t/[slug]/contabilidad/compras", "page");
  return { success: true, orderId: order.id };
}

export async function receivePurchaseOrder(orderId: string) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  // Get order items
  const { data: items } = await supabase
    .from("purchase_order_items")
    .select("*, products(id, stock_quantity)")
    .eq("purchase_order_id", orderId)
    .eq("tenant_id", tenantId);

  if (!items) return { error: "Orden no encontrada" };

  // Update stock for items linked to products
  for (const item of items) {
    if (item.product_id) {
      // Create inventory movement
      await supabase.from("inventory_movements").insert({
        tenant_id: tenantId,
        product_id: item.product_id,
        type: "purchase",
        quantity: item.quantity,
        reference_id: orderId,
        notes: `Orden de compra recibida`,
      });

      // Update product stock
      const product = item.products as unknown as { id: string; stock_quantity: number } | null;
      if (product) {
        await supabase
          .from("products")
          .update({ stock_quantity: (product.stock_quantity ?? 0) + item.quantity })
          .eq("id", item.product_id)
          .eq("tenant_id", tenantId);
      }
    }
  }

  // Mark order as received
  const { error } = await supabase
    .from("purchase_orders")
    .update({ status: "received", received_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("tenant_id", tenantId);

  if (error) return { error: error.message };

  revalidatePath("/t/[slug]/contabilidad/compras", "page");
  return { success: true };
}

export async function cancelPurchaseOrder(orderId: string) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  const { error } = await supabase
    .from("purchase_orders")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("tenant_id", tenantId);

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/contabilidad/compras", "page");
  return { success: true };
}

// ─── Pagos a proveedores ──────────────────────────────────────────────────────

export async function createSupplierPayment(data: {
  purchase_order_id: string;
  supplier_id: string | null;
  amount: number;
  payment_method: string;
  notes: string;
}) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  // Verify the order belongs to this tenant
  const { data: order } = await supabase
    .from("purchase_orders")
    .select("id, total_amount, paid_amount")
    .eq("id", data.purchase_order_id)
    .eq("tenant_id", tenantId)
    .single();

  if (!order) return { error: "Orden no encontrada" };

  const remaining = order.total_amount - order.paid_amount;
  if (data.amount > remaining + 0.01) {
    return { error: `El pago ($${data.amount}) supera el saldo pendiente ($${remaining.toFixed(2)})` };
  }

  const { error } = await supabase.from("supplier_payments").insert({
    tenant_id: tenantId,
    purchase_order_id: data.purchase_order_id,
    supplier_id: data.supplier_id,
    amount: data.amount,
    payment_method: data.payment_method,
    notes: data.notes || null,
  });

  if (error) return { error: error.message };

  // Update order status if fully paid
  const newPaid = order.paid_amount + data.amount;
  if (newPaid >= order.total_amount - 0.01) {
    await supabase
      .from("purchase_orders")
      .update({ status: "received", updated_at: new Date().toISOString() })
      .eq("id", data.purchase_order_id)
      .eq("tenant_id", tenantId);
  } else if (newPaid > 0) {
    await supabase
      .from("purchase_orders")
      .update({ status: "partial", updated_at: new Date().toISOString() })
      .eq("id", data.purchase_order_id)
      .eq("tenant_id", tenantId);
  }

  revalidatePath("/t/[slug]/contabilidad/compras", "page");
  return { success: true };
}

// ─── Asientos manuales ────────────────────────────────────────────────────────

export async function createAccountingEntry(formData: FormData) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return { error: "No autenticado" };

  const { error } = await supabase.from("accounting_entries").insert({
    tenant_id: tenantId,
    type: formData.get("type") as string,
    category: (formData.get("category") as string) || "otros",
    amount: parseFloat(formData.get("amount") as string),
    description: formData.get("description") as string,
    entry_date: (formData.get("entry_date") as string) || new Date().toISOString().slice(0, 10),
  });

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/contabilidad", "page");
  return { success: true };
}

export async function getAccountingEntries(limit = 50) {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return [];

  const { data } = await supabase
    .from("accounting_entries")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("entry_date", { ascending: false })
    .limit(limit);

  return data ?? [];
}

// ─── Dashboard / Resumen financiero ──────────────────────────────────────────

export async function getAccountingDashboard() {
  const supabase = await createClient();
  const tenantId = await getTenantId();
  if (!tenantId) return null;

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [ticketsRes, paymentsRes, entriesRes, pendingOrdersRes, suppliersRes] = await Promise.all([
    // Ingresos del mes (tickets pagados)
    supabase
      .from("tickets")
      .select("total")
      .eq("tenant_id", tenantId)
      .eq("payment_status", "paid")
      .gte("created_at", startOfMonth.toISOString()),

    // Pagos a proveedores del mes
    supabase
      .from("supplier_payments")
      .select("amount")
      .eq("tenant_id", tenantId)
      .gte("paid_at", startOfMonth.toISOString()),

    // Egresos manuales del mes
    supabase
      .from("accounting_entries")
      .select("amount, type")
      .eq("tenant_id", tenantId)
      .gte("entry_date", startOfMonth.toISOString().slice(0, 10)),

    // Órdenes pendientes de pago
    supabase
      .from("purchase_orders")
      .select("id, order_number, total_amount, paid_amount, status, suppliers(name)")
      .eq("tenant_id", tenantId)
      .in("status", ["pending", "partial", "received"])
      .gt("total_amount", 0)
      .order("created_at", { ascending: false })
      .limit(10),

    // Cantidad de proveedores activos
    supabase
      .from("suppliers")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .eq("is_active", true),
  ]);

  const income = (ticketsRes.data ?? []).reduce((s, t) => s + (t.total ?? 0), 0);

  const supplierExpenses = (paymentsRes.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
  const manualExpenses = (entriesRes.data ?? [])
    .filter((e) => e.type === "expense")
    .reduce((s, e) => s + (e.amount ?? 0), 0);
  const manualIncome = (entriesRes.data ?? [])
    .filter((e) => e.type === "income")
    .reduce((s, e) => s + (e.amount ?? 0), 0);

  const totalIncome = income + manualIncome;
  const totalExpenses = supplierExpenses + manualExpenses;
  const netBalance = totalIncome - totalExpenses;

  const pendingOrders = (pendingOrdersRes.data ?? []).filter(
    (o) => o.paid_amount < o.total_amount
  );
  const totalPending = pendingOrders.reduce(
    (s, o) => s + (o.total_amount - o.paid_amount),
    0
  );

  return {
    income: totalIncome,
    expenses: totalExpenses,
    netBalance,
    supplierExpenses,
    totalPending,
    pendingOrders,
    supplierCount: suppliersRes.count ?? 0,
    monthLabel: startOfMonth.toLocaleDateString("es-PY", { month: "long", year: "numeric" }),
  };
}
