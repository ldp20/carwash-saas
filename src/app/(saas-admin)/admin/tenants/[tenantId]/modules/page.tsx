import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ModuleToggleGrid from "./_components/ModuleToggleGrid";

export default async function TenantModulesPage({ params }: { params: { tenantId: string } }) {
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, name, plan_id, plans!inner(id, name, label)")
    .eq("id", params.tenantId)
    .single();

  if (!tenant) notFound();

  const { data: allModules } = await supabase
    .from("modules")
    .select("*")
    .order("sort_order");

  const { data: planModules } = await supabase
    .from("plan_modules")
    .select("module_id")
    .eq("plan_id", tenant.plan_id);

  const { data: overrides } = await supabase
    .from("tenant_modules")
    .select("*")
    .eq("tenant_id", tenant.id);

  const planModuleIds = new Set((planModules ?? []).map((pm) => pm.module_id));

  const modulesWithStatus = (allModules ?? []).map((mod) => {
    const override = overrides?.find((o) => o.module_id === mod.id);
    const inPlan = planModuleIds.has(mod.id);
    const enabled = override?.overridden ? override.enabled : inPlan;

    return {
      ...mod,
      inPlan,
      enabled,
      overridden: override?.overridden ?? false,
    };
  });

  const plan = tenant.plans as unknown as { label: string } | null;

  return (
    <div className="p-8 max-w-3xl">
      <Link
        href={`/admin/tenants/${tenant.id}`}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al detalle
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Módulos — {tenant.name}</h1>
        <p className="text-gray-500 text-sm mt-1">
          Plan actual: <strong>{plan?.label}</strong>. Los módulos del plan están marcados en gris.
          Podés agregar o quitar módulos de forma individual para este cliente.
        </p>
      </div>

      <ModuleToggleGrid tenantId={tenant.id} modules={modulesWithStatus} />
    </div>
  );
}
