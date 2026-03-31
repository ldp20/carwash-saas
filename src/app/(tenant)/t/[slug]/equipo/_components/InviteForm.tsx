"use client";

import { useState } from "react";
import { toast } from "sonner";
import { inviteUser } from "@/actions/users";
import { Send, Loader2 } from "lucide-react";

const ROLES = [
  { value: "admin",    label: "Administrador", desc: "Puede gestionar casi todo excepto facturación" },
  { value: "employee", label: "Empleado",       desc: "Acceso a caja y servicios" },
  { value: "cashier",  label: "Cajero",         desc: "Solo acceso a la caja / POS" },
];

export default function InviteForm({ tenantId, slug }: { tenantId: string; slug: string }) {
  const [email, setEmail]   = useState("");
  const [role, setRole]     = useState("employee");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    const result = await inviteUser(tenantId, email.trim(), role);
    setLoading(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(`Invitación enviada a ${email}`);
      setEmail("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@ejemplo.com"
          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
        >
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Invitar
        </button>
      </div>
      <p className="text-xs text-gray-400">
        {ROLES.find((r) => r.value === role)?.desc}
      </p>
    </form>
  );
}
