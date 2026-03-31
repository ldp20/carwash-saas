"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function getTenants() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tenants")
    .select("*, plans(name, label)")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

export async function getTenant(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tenants")
    .select("*, plans(name, label)")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function createTenant(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const planId = formData.get("plan_id") as string;
  const ownerPassword = formData.get("owner_password") as string;
  const ownerName = formData.get("owner_name") as string;

  const adminSupabase = createAdminClient();
  const slug = slugify(name);

  // Create tenant
  const { data: tenant, error: tenantError } = await adminSupabase
    .from("tenants")
    .insert({
      name,
      slug,
      email,
      phone: phone || null,
      plan_id: planId,
      status: "active",
    })
    .select()
    .single();

  if (tenantError) {
    return { error: `Error creando tenant: ${tenantError.message}` };
  }

  // Create default branch
  const { data: branch, error: branchError } = await adminSupabase
    .from("branches")
    .insert({
      tenant_id: tenant.id,
      name: "Casa Central",
      is_active: true,
    })
    .select()
    .single();

  if (branchError) {
    return { error: `Error creando sucursal: ${branchError.message}` };
  }

  // Create default vehicle types
  const vehicleTypes = [
    { name: "Sedán", icon: "🚗", sort_order: 1 },
    { name: "SUV / 4x4", icon: "🚙", sort_order: 2 },
    { name: "Pickup", icon: "🛻", sort_order: 3 },
    { name: "Camión / Van", icon: "🚐", sort_order: 4 },
  ];
  await adminSupabase.from("vehicle_types").insert(
    vehicleTypes.map((vt) => ({ ...vt, tenant_id: tenant.id }))
  );

  // Create owner user in Supabase Auth
  const { data: authUser, error: authError } = await adminSupabase.auth.admin.createUser({
    email,
    password: ownerPassword,
    user_metadata: { full_name: ownerName },
    email_confirm: true,
  });

  if (authError) {
    return { error: `Error creando usuario: ${authError.message}` };
  }

  // Ensure profile exists
  const { error: profileError } = await adminSupabase.from("profiles").upsert({
    id: authUser.user.id,
    full_name: ownerName,
    is_saas_admin: false,
  });

  if (profileError) {
    return { error: `Error creando perfil: ${profileError.message}` };
  }

  // Link user to tenant
  const { error: tuError } = await adminSupabase.from("tenant_users").insert({
    tenant_id: tenant.id,
    user_id: authUser.user.id,
    role: "owner",
    branch_id: branch.id,
    is_active: true,
  });

  if (tuError) {
    return { error: `Error vinculando usuario al negocio: ${tuError.message}` };
  }

  revalidatePath("/admin/tenants");
  return { success: true, tenantId: tenant.id };
}

export async function updateTenantPlanAndBilling(
  tenantId: string,
  planId: string,
  lastPaidAt: string | null,
  nextPaymentAt: string | null
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({
      plan_id: planId,
      last_paid_at: lastPaidAt || null,
      next_payment_at: nextPaymentAt || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", tenantId);

  if (error) return { error: error.message };
  revalidatePath(`/admin/tenants/${tenantId}`);
  revalidatePath("/admin/tenants");
  return { success: true };
}

export async function updateTenantStatus(tenantId: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({ status })
    .eq("id", tenantId);

  if (error) return { error: error.message };
  revalidatePath("/admin/tenants");
  return { success: true };
}

export async function updateTenantPlan(tenantId: string, planId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenants")
    .update({ plan_id: planId })
    .eq("id", tenantId);

  if (error) return { error: error.message };
  revalidatePath(`/admin/tenants/${tenantId}`);
  return { success: true };
}

export async function getTenantWithModules(tenantId: string) {
  const supabase = await createClient();

  const [tenantRes, modulesRes, , overridesRes] = await Promise.all([
    supabase.from("tenants").select("*, plans!inner(id, name, label)").eq("id", tenantId).single(),
    supabase.from("modules").select("*").order("sort_order"),
    supabase
      .from("plan_modules")
      .select("module_id")
      .eq("plan_id", supabase.from("tenants").select("plan_id").eq("id", tenantId).single() as unknown as string),
    supabase.from("tenant_modules").select("*").eq("tenant_id", tenantId),
  ]);

  return {
    tenant: tenantRes.data,
    modules: modulesRes.data ?? [],
    overrides: overridesRes.data ?? [],
  };
}

export async function setModuleOverride(
  tenantId: string,
  moduleId: string,
  enabled: boolean
) {
  const supabase = await createClient();

  const { error } = await supabase.from("tenant_modules").upsert(
    { tenant_id: tenantId, module_id: moduleId, enabled, overridden: true },
    { onConflict: "tenant_id,module_id" }
  );

  if (error) return { error: error.message };
  revalidatePath(`/admin/tenants/${tenantId}/modules`);
  return { success: true };
}

// ─── Plan module management ───────────────────────────────────────────────────

export async function togglePlanModule(planId: string, moduleId: string, add: boolean) {
  const supabase = await createClient();

  if (add) {
    const { error } = await supabase
      .from("plan_modules")
      .insert({ plan_id: planId, module_id: moduleId });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("plan_modules")
      .delete()
      .eq("plan_id", planId)
      .eq("module_id", moduleId);
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/plans");
  return { success: true };
}

export async function removeModuleOverride(tenantId: string, moduleId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("tenant_modules")
    .delete()
    .eq("tenant_id", tenantId)
    .eq("module_id", moduleId);

  if (error) return { error: error.message };
  revalidatePath(`/admin/tenants/${tenantId}/modules`);
  return { success: true };
}
