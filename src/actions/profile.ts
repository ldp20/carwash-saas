"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

export async function getProfile() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, is_saas_admin")
    .eq("id", user.id)
    .single();

  return {
    id:           user.id,
    email:        user.email ?? "",
    full_name:    profile?.full_name ?? "",
    avatar_url:   profile?.avatar_url ?? null,
    is_saas_admin: profile?.is_saas_admin ?? false,
    created_at:   user.created_at,
  };
}

export async function updateProfile(fullName: string, slug?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  if (!fullName.trim()) return { error: "El nombre no puede estar vacío" };

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName.trim() })
    .eq("id", user.id);

  if (error) return { error: error.message };

  if (slug) revalidatePath(`/t/${slug}/perfil`);
  else revalidatePath("/admin/perfil");

  return { success: true };
}

export async function getTenantBillingInfo(tenantId: string) {
  const adminSupabase = createAdminClient();

  const { data: tenant } = await adminSupabase
    .from("tenants")
    .select("plan_id, last_paid_at, next_payment_at, status, plans(id, name, label, price_monthly, description)")
    .eq("id", tenantId)
    .single();

  if (!tenant) return null;

  const plan = tenant.plans as unknown as {
    id: string; name: string; label: string; price_monthly: number; description: string | null;
  } | null;

  // Días restantes hasta el próximo pago
  let daysLeft: number | null = null;
  if (tenant.next_payment_at) {
    const diff = new Date(tenant.next_payment_at).getTime() - Date.now();
    daysLeft = Math.round(diff / (1000 * 60 * 60 * 24));
  }

  return {
    plan,
    last_paid_at:    tenant.last_paid_at,
    next_payment_at: tenant.next_payment_at,
    status:          tenant.status,
    daysLeft,
  };
}

export async function getTenantPaymentHistory(tenantId: string) {
  const adminSupabase = createAdminClient();

  const { data } = await adminSupabase
    .from("payment_intents")
    .select("id, status, amount, plan_id, created_at, processed_at, metadata, plans(label)")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(20);

  return data ?? [];
}

export async function getAllPlans() {
  const adminSupabase = createAdminClient();
  const { data } = await adminSupabase
    .from("plans")
    .select("id, name, label, price_monthly, description")
    .order("price_monthly");
  return data ?? [];
}

export async function updateProfilePassword(
  currentPassword: string,
  newPassword: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) return { error: "No autenticado" };

  if (newPassword.length < 8)
    return { error: "La contraseña debe tener al menos 8 caracteres" };

  // Verificar contraseña actual intentando hacer sign in
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email:    user.email,
    password: currentPassword,
  });

  if (signInErr) return { error: "La contraseña actual es incorrecta" };

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };

  return { success: true };
}
