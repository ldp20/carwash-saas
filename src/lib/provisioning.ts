/**
 * Lógica central de provisioning de un nuevo tenant.
 * Usada por:
 *  - Admin manual (actions/tenants.ts → createTenant)
 *  - Auto-registro post-pago (api/payments/bancard/confirm)
 */

import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export type ProvisioningInput = {
  businessName: string;
  ownerName: string;
  email: string;
  phone?: string | null;
  password: string;
  planId: string;
  status?: "active" | "trial";
  trialEndsAt?: string;
};

export type ProvisioningResult =
  | { success: true; tenantId: string; slug: string }
  | { success: false; error: string };

export async function provisionTenant(
  input: ProvisioningInput
): Promise<ProvisioningResult> {
  const adminSupabase = createAdminClient();
  const slug = slugify(input.businessName);

  // 1. Verificar que el slug no esté en uso
  const { data: existing } = await adminSupabase
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .single();

  if (existing) {
    // Si hay colisión, agregar sufijo numérico
    const { count } = await adminSupabase
      .from("tenants")
      .select("id", { count: "exact", head: true })
      .ilike("slug", `${slug}%`);
    const uniqueSlug = `${slug}-${(count ?? 0) + 1}`;
    return provisionTenantWithSlug({ ...input, slug: uniqueSlug });
  }

  return provisionTenantWithSlug({ ...input, slug });
}

async function provisionTenantWithSlug(
  input: ProvisioningInput & { slug: string }
): Promise<ProvisioningResult> {
  const adminSupabase = createAdminClient();

  // 1. Crear tenant
  const { data: tenant, error: tenantError } = await adminSupabase
    .from("tenants")
    .insert({
      name:           input.businessName,
      slug:           input.slug,
      email:          input.email,
      phone:          input.phone || null,
      plan_id:        input.planId,
      status:         input.status ?? "active",
      trial_ends_at:  input.trialEndsAt ?? null,
    })
    .select()
    .single();

  if (tenantError || !tenant) {
    return { success: false, error: `Error creando negocio: ${tenantError?.message}` };
  }

  // 2. Crear sucursal principal
  const { data: branch, error: branchError } = await adminSupabase
    .from("branches")
    .insert({ tenant_id: tenant.id, name: "Casa Central", is_active: true })
    .select()
    .single();

  if (branchError || !branch) {
    return { success: false, error: `Error creando sucursal: ${branchError?.message}` };
  }

  // 3. Tipos de vehículos por defecto
  await adminSupabase.from("vehicle_types").insert([
    { tenant_id: tenant.id, name: "Sedán",        icon: "🚗", sort_order: 1 },
    { tenant_id: tenant.id, name: "SUV / 4x4",    icon: "🚙", sort_order: 2 },
    { tenant_id: tenant.id, name: "Pickup",        icon: "🛻", sort_order: 3 },
    { tenant_id: tenant.id, name: "Camión / Van",  icon: "🚐", sort_order: 4 },
  ]);

  // 4. Crear usuario en Supabase Auth
  const { data: authUser, error: authError } = await adminSupabase.auth.admin.createUser({
    email:         input.email,
    password:      input.password,
    user_metadata: { full_name: input.ownerName },
    email_confirm: true,
  });

  if (authError || !authUser.user) {
    return { success: false, error: `Error creando usuario: ${authError?.message}` };
  }

  // 5. Perfil
  await adminSupabase.from("profiles").upsert({
    id:            authUser.user.id,
    full_name:     input.ownerName,
    is_saas_admin: false,
  });

  // 6. Vincular usuario al tenant
  const { error: tuError } = await adminSupabase.from("tenant_users").insert({
    tenant_id: tenant.id,
    user_id:   authUser.user.id,
    role:      "owner",
    branch_id: branch.id,
    is_active: true,
  });

  if (tuError) {
    return { success: false, error: `Error vinculando usuario: ${tuError.message}` };
  }

  return { success: true, tenantId: tenant.id, slug: input.slug };
}
