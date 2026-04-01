"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createEmployee(tenantId: string, slug: string, data: {
  full_name: string;
  phone?: string;
  role: string;
  branch_id?: string;
  salary?: number;
  hired_at?: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.from("employees").insert({
    tenant_id: tenantId,
    full_name: data.full_name,
    phone:     data.phone || null,
    role:      data.role,
    branch_id: data.branch_id || null,
    salary:    data.salary || null,
    hired_at:  data.hired_at || null,
    is_active: true,
  });

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/empleados`);
  return { success: true };
}

export async function toggleEmployeeActive(employeeId: string, isActive: boolean, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("employees")
    .update({ is_active: !isActive })
    .eq("id", employeeId);

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/empleados`);
  return { success: true };
}
