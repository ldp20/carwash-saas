import { createClient } from "@/lib/supabase/server";
import { getTenantMembers, getPendingInvitations } from "@/actions/users";
import { Users } from "lucide-react";
import InviteForm from "./_components/InviteForm";
import MembersList from "./_components/MembersList";

export default async function EquipoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .single();

  if (!tenant) return <div>Tenant no encontrado</div>;

  // Verificar que el usuario actual sea owner o admin
  const { data: { user } } = await supabase.auth.getUser();
  const { data: currentMember } = await supabase
    .from("tenant_users")
    .select("role")
    .eq("tenant_id", tenant.id)
    .eq("user_id", user!.id)
    .single();

  const canManage = ["owner", "admin"].includes(currentMember?.role ?? "");

  const [members, invitations] = await Promise.all([
    getTenantMembers(tenant.id),
    getPendingInvitations(tenant.id),
  ]);

  return (
    <div className="p-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Users className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Equipo</h1>
          <p className="text-sm text-gray-500">
            Gestioná los usuarios con acceso a tu negocio
          </p>
        </div>
      </div>

      {/* Invitar nuevo usuario */}
      {canManage && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Invitar nuevo usuario</h2>
          <InviteForm tenantId={tenant.id} slug={slug} />
        </div>
      )}

      {/* Invitaciones pendientes */}
      {invitations.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 mb-6">
          <h2 className="text-sm font-semibold text-yellow-800 mb-3">
            Invitaciones pendientes ({invitations.length})
          </h2>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-yellow-100">
                <div>
                  <p className="text-sm font-medium text-gray-800">{inv.email}</p>
                  <p className="text-xs text-gray-400 capitalize">{inv.role}</p>
                </div>
                <span className="text-xs text-yellow-600 font-medium">Pendiente</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lista de miembros */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-700">
            Miembros activos ({members.filter((m) => m.is_active).length})
          </h2>
        </div>
        <MembersList
          members={members}
          slug={slug}
          canManage={canManage}
          currentUserId={user!.id}
        />
      </div>
    </div>
  );
}
