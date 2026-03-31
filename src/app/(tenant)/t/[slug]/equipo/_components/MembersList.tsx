"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateMemberRole, deactivateMember } from "@/actions/users";
import type { TenantMember } from "@/actions/users";
import { UserX, ChevronDown } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  owner:    "Dueño",
  admin:    "Administrador",
  employee: "Empleado",
  cashier:  "Cajero",
};
const ROLE_COLORS: Record<string, string> = {
  owner:    "bg-purple-100 text-purple-700",
  admin:    "bg-blue-100 text-blue-700",
  employee: "bg-green-100 text-green-700",
  cashier:  "bg-yellow-100 text-yellow-700",
};

const CHANGEABLE_ROLES = ["admin", "employee", "cashier"];

export default function MembersList({
  members,
  slug,
  canManage,
  currentUserId,
}: {
  members: TenantMember[];
  slug: string;
  canManage: boolean;
  currentUserId: string;
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const active   = members.filter((m) => m.is_active);
  const inactive = members.filter((m) => !m.is_active);

  async function handleRoleChange(memberId: string, newRole: string) {
    setLoadingId(memberId);
    const result = await updateMemberRole(memberId, newRole, slug);
    setLoadingId(null);
    if (result.error) toast.error(result.error);
    else toast.success("Rol actualizado");
  }

  async function handleDeactivate(memberId: string, name: string) {
    if (!confirm(`¿Desactivar el acceso de ${name}?`)) return;
    setLoadingId(memberId);
    const result = await deactivateMember(memberId, slug);
    setLoadingId(null);
    if (result.error) toast.error(result.error);
    else toast.success("Usuario desactivado");
  }

  function MemberRow({ m }: { m: TenantMember }) {
    const profile = m.profiles as { full_name: string | null } | null;
    const name    = profile?.full_name ?? "Sin nombre";
    const isMe    = m.user_id === currentUserId;
    const isOwner = m.role === "owner";

    return (
      <tr className="hover:bg-gray-50">
        <td className="px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-primary">
                {name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">
                {name} {isMe && <span className="text-xs text-gray-400">(vos)</span>}
              </p>
            </div>
          </div>
        </td>
        <td className="px-5 py-3">
          {canManage && !isOwner && !isMe ? (
            <div className="relative inline-block">
              <select
                value={m.role}
                onChange={(e) => handleRoleChange(m.id, e.target.value)}
                disabled={loadingId === m.id}
                className="appearance-none pr-7 pl-2 py-1 border border-gray-200 rounded-lg text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
              >
                {CHANGEABLE_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
            </div>
          ) : (
            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${ROLE_COLORS[m.role] ?? ""}`}>
              {ROLE_LABELS[m.role] ?? m.role}
            </span>
          )}
        </td>
        <td className="px-5 py-3 text-right">
          {canManage && !isOwner && !isMe && (
            <button
              onClick={() => handleDeactivate(m.id, name)}
              disabled={loadingId === m.id}
              title="Revocar acceso"
              className="text-gray-400 hover:text-red-500 p-1 transition-colors disabled:opacity-40"
            >
              <UserX className="w-4 h-4" />
            </button>
          )}
        </td>
      </tr>
    );
  }

  return (
    <table className="w-full text-sm">
      <thead className="bg-gray-50 border-b border-gray-100">
        <tr className="text-xs text-gray-500 uppercase tracking-wide">
          <th className="px-5 py-3 text-left">Usuario</th>
          <th className="px-5 py-3 text-left">Rol</th>
          <th className="px-5 py-3" />
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-50">
        {active.map((m) => <MemberRow key={m.id} m={m} />)}
        {inactive.length > 0 && (
          <>
            <tr>
              <td colSpan={3} className="px-5 py-2 text-xs text-gray-400 bg-gray-50 font-medium">
                Acceso revocado
              </td>
            </tr>
            {inactive.map((m) => (
              <tr key={m.id} className="opacity-50">
                <td className="px-5 py-3">
                  <p className="text-sm text-gray-500 line-through">
                    {(m.profiles as { full_name: string | null } | null)?.full_name ?? "Sin nombre"}
                  </p>
                </td>
                <td className="px-5 py-3">
                  <span className="text-xs text-gray-400">{ROLE_LABELS[m.role] ?? m.role}</span>
                </td>
                <td />
              </tr>
            ))}
          </>
        )}
      </tbody>
    </table>
  );
}
