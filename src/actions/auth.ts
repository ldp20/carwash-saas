"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Email o contraseña incorrectos." };
  }

  // Determine where to redirect
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Error de autenticación." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_saas_admin")
    .eq("id", user.id)
    .single();

  if ((profile as { is_saas_admin?: boolean } | null)?.is_saas_admin) {
    redirect("/admin");
  }

  const { data: tenantUser } = await supabase
    .from("tenant_users")
    .select("tenants!inner(slug)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();

  const tenant = (tenantUser as unknown as { tenants: { slug: string } | null } | null)?.tenants;

  if (tenant?.slug) {
    redirect(`/t/${tenant.slug}/dashboard`);
  }

  return { error: "Tu cuenta no está vinculada a ningún negocio. Contacta al administrador." };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function sendPasswordReset(email: string) {
  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/reset-password`,
  });

  if (error) return { error: "No pudimos enviar el email. Verificá la dirección ingresada." };
  return { success: true };
}

export async function updatePassword(password: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { success: true };
}
