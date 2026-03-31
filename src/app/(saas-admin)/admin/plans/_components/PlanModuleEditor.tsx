"use client";

import { useState } from "react";
import { toast } from "sonner";
import { togglePlanModule } from "@/actions/tenants";
import {
  LayoutDashboard, Sparkles, CreditCard, Users, Calendar,
  UserCheck, BarChart3, Package, Building2, Bell, BookOpen,
} from "lucide-react";
import type { ModuleKey } from "@/lib/constants";

const MODULE_ICONS: Record<string, React.ElementType> = {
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

type Plan = {
  id: string;
  name: string;
  label: string;
  price_monthly: number;
  description: string | null;
  plan_modules: { module_id: string }[];
};

type Module = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  sort_order: number;
};

export default function PlanModuleEditor({
  plans,
  allModules,
}: {
  plans: Plan[];
  allModules: Module[];
}) {
  // Build initial state: planId -> Set of moduleIds
  const [planModules, setPlanModules] = useState<Record<string, Set<string>>>(() =>
    Object.fromEntries(
      plans.map((p) => [p.id, new Set(p.plan_modules.map((pm) => pm.module_id))])
    )
  );
  const [loading, setLoading] = useState<string | null>(null); // "planId-moduleId"

  async function handleToggle(planId: string, moduleId: string, currentlyEnabled: boolean) {
    const key = `${planId}-${moduleId}`;
    setLoading(key);

    const result = await togglePlanModule(planId, moduleId, !currentlyEnabled);

    if (result.error) {
      toast.error(result.error);
    } else {
      setPlanModules((prev) => {
        const updated = new Set(prev[planId]);
        if (currentlyEnabled) {
          updated.delete(moduleId);
        } else {
          updated.add(moduleId);
        }
        return { ...prev, [planId]: updated };
      });
      toast.success(`Módulo ${currentlyEnabled ? "quitado de" : "agregado a"} ${plans.find((p) => p.id === planId)?.label}`);
    }

    setLoading(null);
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full bg-white rounded-xl border border-gray-200 overflow-hidden">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="px-5 py-4 text-left text-sm font-semibold text-gray-700 w-56">
              Módulo
            </th>
            {plans.map((plan) => (
              <th key={plan.id} className="px-5 py-4 text-center">
                <p className="text-sm font-bold text-gray-900">{plan.label}</p>
                <p className="text-xs text-gray-400 font-normal mt-0.5">
                  Gs. {Math.round(plan.price_monthly).toLocaleString("es-PY")}/mes
                </p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {allModules.map((mod) => {
            const Icon = MODULE_ICONS[mod.key] ?? LayoutDashboard;
            return (
              <tr key={mod.id} className="hover:bg-gray-50/50">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-gray-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{mod.label}</p>
                      {mod.description && (
                        <p className="text-xs text-gray-400 leading-tight line-clamp-1">{mod.description}</p>
                      )}
                    </div>
                  </div>
                </td>
                {plans.map((plan) => {
                  const enabled = planModules[plan.id]?.has(mod.id) ?? false;
                  const isLoading = loading === `${plan.id}-${mod.id}`;

                  return (
                    <td key={plan.id} className="px-5 py-3 text-center">
                      <button
                        onClick={() => handleToggle(plan.id, mod.id, enabled)}
                        disabled={isLoading}
                        title={enabled ? "Quitar del plan" : "Agregar al plan"}
                        className={`
                          relative w-11 h-6 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
                          disabled:opacity-50 disabled:cursor-not-allowed
                          ${enabled ? "bg-primary" : "bg-gray-200"}
                        `}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                            enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-xs text-gray-400 mt-3 text-center">
        Los cambios se aplican inmediatamente. Los clientes verán los módulos actualizados en su próxima carga.
      </p>
    </div>
  );
}
