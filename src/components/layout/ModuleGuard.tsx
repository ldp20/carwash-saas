"use client";

import { useTenant } from "@/context/TenantContext";
import { Lock } from "lucide-react";

export default function ModuleGuard({
  moduleKey,
  children,
}: {
  moduleKey: string;
  children: React.ReactNode;
}) {
  const { hasModule, tenant } = useTenant();

  if (!hasModule(moduleKey)) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center px-8">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <Lock className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Módulo no disponible</h2>
        <p className="text-gray-500 text-sm max-w-sm">
          Este módulo no está incluido en el plan{" "}
          <strong>{tenant.planName}</strong>. Contacta al administrador para habilitarlo.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
