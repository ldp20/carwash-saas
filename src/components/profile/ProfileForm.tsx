"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateProfile, updateProfilePassword } from "@/actions/profile";
import { User, Lock, Save, Loader2, Eye, EyeOff, Mail, Shield } from "lucide-react";

type Profile = {
  id: string;
  email: string;
  full_name: string;
  is_saas_admin: boolean;
  created_at: string;
  userRole?: string;
  businessName?: string;
};

export default function ProfileForm({
  profile,
  slug,
}: {
  profile: Profile;
  slug?: string; // undefined = admin panel
}) {
  // ── Info personal ──
  const [name, setName]       = useState(profile.full_name);
  const [savingInfo, setSavingInfo] = useState(false);

  // ── Contraseña ──
  const [currentPwd, setCurrentPwd]   = useState("");
  const [newPwd, setNewPwd]           = useState("");
  const [confirmPwd, setConfirmPwd]   = useState("");
  const [showPwd, setShowPwd]         = useState(false);
  const [savingPwd, setSavingPwd]     = useState(false);

  const ROLE_LABELS: Record<string, string> = {
    owner:    "Dueño / Propietario",
    admin:    "Administrador",
    employee: "Empleado",
    cashier:  "Cajero",
  };

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSavingInfo(true);
    const result = await updateProfile(name, slug);
    setSavingInfo(false);
    if (result.error) toast.error(result.error);
    else toast.success("Perfil actualizado");
  }

  async function handleSavePwd(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd !== confirmPwd) { toast.error("Las contraseñas no coinciden"); return; }
    if (newPwd.length < 8)    { toast.error("Mínimo 8 caracteres"); return; }

    setSavingPwd(true);
    const result = await updateProfilePassword(currentPwd, newPwd);
    setSavingPwd(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Contraseña actualizada correctamente");
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    }
  }

  const initials = (profile.full_name || profile.email)
    .split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <div className="space-y-6 max-w-2xl">

      {/* ── Avatar + resumen ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold text-white">{initials || "?"}</span>
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold text-gray-900 truncate">
            {profile.full_name || "Sin nombre"}
          </p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Mail className="w-3 h-3" /> {profile.email}
            </span>
            {profile.is_saas_admin ? (
              <span className="flex items-center gap-1 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
                <Shield className="w-3 h-3" /> Super Admin
              </span>
            ) : profile.userRole ? (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                {ROLE_LABELS[profile.userRole] ?? profile.userRole}
              </span>
            ) : null}
            {profile.businessName && (
              <span className="text-xs text-gray-400">— {profile.businessName}</span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Miembro desde {new Date(profile.created_at).toLocaleDateString("es-PY", {
              year: "numeric", month: "long", day: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* ── Datos personales ── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
          <User className="w-4 h-4 text-gray-500" />
          <h2 className="font-semibold text-gray-900 text-sm">Datos personales</h2>
        </div>
        <form onSubmit={handleSaveInfo} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre completo"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full px-3 py-2 border border-gray-100 rounded-lg text-sm bg-gray-50 text-gray-400 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">
              El email no se puede cambiar desde aquí.
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingInfo || name.trim() === profile.full_name}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {savingInfo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Guardar cambios
            </button>
          </div>
        </form>
      </div>

      {/* ── Cambio de contraseña ── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
          <Lock className="w-4 h-4 text-gray-500" />
          <h2 className="font-semibold text-gray-900 text-sm">Cambiar contraseña</h2>
        </div>
        <form onSubmit={handleSavePwd} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contraseña actual
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                required
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                placeholder="Tu contraseña actual"
                className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nueva contraseña
              </label>
              <input
                type={showPwd ? "text" : "password"}
                required
                minLength={8}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Mín. 8 caracteres"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirmar nueva
              </label>
              <input
                type={showPwd ? "text" : "password"}
                required
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Repetí la contraseña"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                  confirmPwd && newPwd !== confirmPwd ? "border-red-300" : "border-gray-200"
                }`}
              />
            </div>
          </div>

          {confirmPwd && newPwd !== confirmPwd && (
            <p className="text-xs text-red-500">Las contraseñas no coinciden</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPwd || !currentPwd || !newPwd || !confirmPwd}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              Actualizar contraseña
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
