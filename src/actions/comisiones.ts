"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type CommissionType = "percentage" | "fixed";

export type EmployeeCommissionRule = {
  id?: string;
  employee_id: string;
  tenant_id: string;
  type: CommissionType;
  value: number;
  notes?: string | null;
};

export type CommissionReportRow = {
  employee_id: string;
  full_name: string;
  role: string;
  ticket_count: number;
  total_sales: number;
  commission_type: CommissionType | null;
  commission_value: number;
  total_commission: number;
  settlement_status?: "pending" | "paid" | null;
  settlement_id?: string | null;
};

// ── Get commission rules for all employees ─────────────────────────────────
export async function getEmployeeCommissions(tenantId: string): Promise<EmployeeCommissionRule[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("employee_commissions")
    .select("*")
    .eq("tenant_id", tenantId);
  return (data as EmployeeCommissionRule[]) ?? [];
}

// ── Upsert commission rule ─────────────────────────────────────────────────
export async function upsertEmployeeCommission(rule: EmployeeCommissionRule) {
  const supabase = await createClient();
  const { error } = await supabase.from("employee_commissions").upsert(
    {
      tenant_id: rule.tenant_id,
      employee_id: rule.employee_id,
      type: rule.type,
      value: rule.value,
      notes: rule.notes ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "employee_id" }
  );
  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/empleados", "page");
  return { success: true };
}

// ── Delete commission rule ─────────────────────────────────────────────────
export async function deleteEmployeeCommission(employeeId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("employee_commissions")
    .delete()
    .eq("employee_id", employeeId);
  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/empleados", "page");
  return { success: true };
}

// ── Get commission report for a month ─────────────────────────────────────
export async function getCommissionReport(
  tenantId: string,
  month: number,
  year: number
): Promise<CommissionReportRow[]> {
  const supabase = await createClient();

  const start = new Date(year, month - 1, 1).toISOString().slice(0, 10);
  const end = new Date(year, month, 0).toISOString().slice(0, 10); // last day

  // Fetch active employees with their commission rules
  const { data: employees } = await supabase
    .from("employees")
    .select("id, full_name, role, employee_commissions(type, value)")
    .eq("tenant_id", tenantId)
    .eq("is_active", true)
    .order("full_name");

  // Fetch paid tickets in this period that have a cashier assigned
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, cashier_id, total")
    .eq("tenant_id", tenantId)
    .eq("payment_status", "paid")
    .gte("created_at", `${start}T00:00:00`)
    .lte("created_at", `${end}T23:59:59`)
    .not("cashier_id", "is", null);

  // Fetch existing settlements for this period
  const { data: settlements } = await supabase
    .from("commission_settlements")
    .select("id, employee_id, status")
    .eq("tenant_id", tenantId)
    .eq("period_start", start)
    .eq("period_end", end);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (employees ?? []).map((emp: any) => {
    const empTickets = (tickets ?? []).filter((t) => t.cashier_id === emp.id);
    const totalSales = empTickets.reduce((sum, t) => sum + Number(t.total ?? 0), 0);
    // employee_commissions is an array due to join, but UNIQUE constraint means max 1
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const commission = Array.isArray(emp.employee_commissions) ? emp.employee_commissions[0] : (emp.employee_commissions as any);
    const settlement = settlements?.find((s) => s.employee_id === emp.id);

    let totalCommission = 0;
    if (commission) {
      if (commission.type === "percentage") {
        totalCommission = totalSales * Number(commission.value) / 100;
      } else {
        totalCommission = empTickets.length * Number(commission.value);
      }
    }

    return {
      employee_id: emp.id,
      full_name: emp.full_name,
      role: emp.role,
      ticket_count: empTickets.length,
      total_sales: totalSales,
      commission_type: commission?.type ?? null,
      commission_value: Number(commission?.value ?? 0),
      total_commission: totalCommission,
      settlement_status: settlement?.status ?? null,
      settlement_id: settlement?.id ?? null,
    };
  });
}

// ── Create settlement (liquidar período) ──────────────────────────────────
export async function settleCommission(
  row: CommissionReportRow,
  tenantId: string,
  month: number,
  year: number
) {
  const supabase = await createClient();
  const start = new Date(year, month - 1, 1).toISOString().slice(0, 10);
  const end = new Date(year, month, 0).toISOString().slice(0, 10);

  const { error } = await supabase.from("commission_settlements").upsert(
    {
      tenant_id: tenantId,
      employee_id: row.employee_id,
      period_start: start,
      period_end: end,
      ticket_count: row.ticket_count,
      total_sales: row.total_sales,
      commission_type: row.commission_type ?? "percentage",
      commission_value: row.commission_value,
      total_commission: row.total_commission,
      status: "pending",
    },
    { onConflict: "employee_id,period_start,period_end" }
  );

  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/empleados/comisiones", "page");
  return { success: true };
}

// ── Mark settlement as paid ───────────────────────────────────────────────
export async function markSettlementPaid(settlementId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("commission_settlements")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", settlementId);
  if (error) return { error: error.message };
  revalidatePath("/t/[slug]/empleados/comisiones", "page");
  return { success: true };
}

// ── Get settlement history ─────────────────────────────────────────────────
export async function getSettlementHistory(tenantId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("commission_settlements")
    .select("*, employees(full_name)")
    .eq("tenant_id", tenantId)
    .order("period_start", { ascending: false })
    .limit(100);
  return data ?? [];
}
