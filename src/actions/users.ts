"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { sendInvitationEmail } from "@/lib/email";

export type TenantMember = {
  id: string;
  user_id: string;
  role: string;
  is_active: boolean;
  branch_id: string | null;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
};

// ─── Listar miembros ──────────────────────────────────────────────────────────

export async function getTenantMembers(tenantId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tenant_users")
    .select("id, user_id, role, is_active, branch_id, profiles(full_name, avatar_url)")
    .eq("tenant_id", tenantId)
    .order("role");

  return (data ?? []) as unknown as TenantMember[];
}

// ─── Listar invitaciones pendientes ───────────────────────────────────────────

export async function getPendingInvitations(tenantId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_invitations")
    .select("id, email, role, expires_at, created_at")
    .eq("tenant_id", tenantId)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  return data ?? [];
}

// ─── Invitar usuario ──────────────────────────────────────────────────────────

export async function inviteUser(tenantId: string, email: string, role: string) {
  const supabase      = await createClient();
  const adminSupabase = createAdminClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  // Verificar que quien invita es owner o admin
  const { data: tu } = await supabase
    .from("tenant_users")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();

  if (!tu || !["owner", "admin"].includes(tu.role)) {
    return { error: "Sin permisos para invitar usuarios" };
  }

  // Obtener info del tenant
  const { data: tenant } = await adminSupabase
    .from("tenants")
    .select("name, slug")
    .eq("id", tenantId)
    .single();

  if (!tenant) return { error: "Tenant no encontrado" };

  // Verificar si ya es miembro
  const { data: existingAuth } = await adminSupabase.auth.admin.listUsers();
  const existingUser = existingAuth?.users?.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    const { data: existingMember } = await supabase
      .from("tenant_users")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("user_id", existingUser.id)
      .single();

    if (existingMember) return { error: "Este email ya es miembro del negocio" };
  }

  // Crear / actualizar invitación
  const { data: invitation, error: invErr } = await adminSupabase
    .from("user_invitations")
    .upsert(
      {
        tenant_id:  tenantId,
        email:      email.toLowerCase(),
        role,
        invited_by: user.id,
        accepted_at: null,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        token:      undefined, // deja que el DEFAULT genere uno nuevo
      },
      { onConflict: "tenant_id,email", ignoreDuplicates: false }
    )
    .select()
    .single();

  if (invErr || !invitation) return { error: invErr?.message ?? "Error creando invitación" };

  // Enviar email
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  sendInvitationEmail({
    email,
    businessName: tenant.name,
    role,
    inviteUrl: `${appUrl}/invite/${invitation.token}`,
  }).catch(console.error);

  revalidatePath(`/t/${tenant.slug}/equipo`);
  return { success: true };
}

// ─── Revocar invitación ───────────────────────────────────────────────────────

export async function revokeInvitation(invitationId: string, slug: string) {
  const supabase = await createClient();
  await supabase.from("user_invitations").delete().eq("id", invitationId);
  revalidatePath(`/t/${slug}/equipo`);
  return { success: true };
}

// ─── Cambiar rol ──────────────────────────────────────────────────────────────

export async function updateMemberRole(
  tenantUserId: string,
  newRole: string,
  slug: string
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenant_users")
    .update({ role: newRole })
    .eq("id", tenantUserId);

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/equipo`);
  return { success: true };
}

// ─── Desactivar miembro ───────────────────────────────────────────────────────

export async function deactivateMember(tenantUserId: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tenant_users")
    .update({ is_active: false })
    .eq("id", tenantUserId);

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/equipo`);
  return { success: true };
}

// ─── Aceptar invitación (desde /invite/[token]) ───────────────────────────────

export async function acceptInvitation(token: string) {
  const adminSupabase = createAdminClient();
  const supabase      = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Debes iniciar sesión primero" };

  const { data: invitation } = await adminSupabase
    .from("user_invitations")
    .select("*, tenants(id, name, slug)")
    .eq("token", token)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .single();

  if (!invitation) return { error: "Invitación inválida o expirada" };

  const tenant = invitation.tenants as unknown as { id: string; name: string; slug: string };

  // Verificar que el email coincide
  if (user.email?.toLowerCase() !== invitation.email.toLowerCase()) {
    return { error: `Esta invitación es para ${invitation.email}` };
  }

  // Crear tenant_user
  const { error: tuError } = await adminSupabase.from("tenant_users").insert({
    tenant_id: tenant.id,
    user_id:   user.id,
    role:      invitation.role,
    is_active: true,
  });

  if (tuError) return { error: tuError.message };

  // Marcar como aceptada
  await adminSupabase
    .from("user_invitations")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  return { success: true, slug: tenant.slug };
}
