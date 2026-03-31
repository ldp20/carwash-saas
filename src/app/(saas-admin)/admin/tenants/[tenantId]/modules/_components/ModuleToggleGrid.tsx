"use client";

import { useState } from "react";
import { setModuleOverride, removeModuleOverride } from "@/actions/tenants";
import { toast } from "sonner";
import { MODULE_LABELS, type ModuleKey } from "@/lib/constants";
import {
  LayoutDashboard, Sparkles, CreditCard, Users, Calendar,
  UserCheck, BarChart3, Package, Building2, Bell, BookOpen,
} from "lucide-react";

const MODULE_ICONS: Record<ModuleKey, React.ElementType> = {
  dashboard: LayoutDashboard,
  servicios: Sparkles,
  caja: CreditCard,
  clientes: Users,
  agenda: Calendar,
  empleados: UserCheck,
  reportes: BarChart3,
  inventario: Package,
  sucursales: Building2,
  notificaciones: Bell,
  contabilidad: BookOpen,
};

type ModuleItem = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  inPlan: boolean;
  enabled: boolean;
  overridden: boolean;
};

export default function ModuleToggleGrid({
  tenantId,
  modules,
}: {
  tenantId: string;
  modules: ModuleItem[];
}) {
  const [states, setStates] = useState<Record<string, { enabled: boolean; overridden: boolean }>>(
    Object.fromEntries(modules.map((m) => [m.id, { enabled: m.enabled, overridden: m.overridden }]))
  );
  const [loading, setLoading] = useState<string | null>(null);

  async function toggle(moduleId: string, moduleKey: string, currentEnabled: boolean) {
    setLoading(moduleId);
    const newEnabled = !currentEnabled;
    const result = await setModuleOverride(tenantId, moduleId, newEnabled);

    if (result.error) {
      toast.error(result.error);
    } else {
      setStates((prev) => ({ ...prev, [moduleId]: { enabled: newEnabled, overridden: true } }));
      toast.success(
        `Módulo "${MODULE_LABELS[moduleKey as ModuleKey] ?? moduleKey}" ${newEnabled ? "activado" : "desactivado"}`
      );
    }
    setLoading(null);
  }

  async function resetOverride(moduleId: string, moduleKey: string, inPlan: boolean) {
    setLoading(moduleId);
    const result = await removeModuleOverride(tenantId, moduleId);

    if (result.error) {
      toast.error(result.error);
    } else {
      setStates((prev) => ({ ...prev, [moduleId]: { enabled: inPlan, overridden: false } }));
      toast.success(`Override removido — módulo vuelve al plan`);
    }
    setLoading(null);
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {modules.map((mod) => {
        const state = states[mod.id];
        const Icon = MODULE_ICONS[mod.key as ModuleKey] ?? LayoutDashboard;
        const isLoading = loading === mod.id;

        return (
          <div
            key={mod.id}
            className={`bg-white rounded-xl border shadow-sm p-4 flex items-center gap-4 transition-opacity ${
              isLoading ? "opacity-60" : ""
            } ${state.enabled ? "border-gray-100" : "border-gray-100 opacity-75"}`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                state.enabled ? "bg-primary/10 text-primary" : "bg-gray-100 text-gray-400"
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-gray-900">{mod.label}</p>
                {mod.inPlan && !state.overridden && (
                  <span className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">Plan</span>
                )}
                {state.overridden && (
                  <span className="text-xs bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded">Override</span>
                )}
              </div>
              {mod.description && (
                <p className="text-xs text-gray-400 mt-0.5 truncate">{mod.description}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {state.overridden && (
                <button
                  onClick={() => resetOverride(mod.id, mod.key, mod.inPlan)}
                  disabled={isLoading}
                  className="text-xs text-gray-400 hover:text-gray-600 underline"
                >
                  Resetear
                </button>
              )}
              <button
                onClick={() => toggle(mod.id, mod.key, state.enabled)}
                disabled={isLoading}
                className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                  state.enabled ? "bg-primary" : "bg-gray-200"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    state.enabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
