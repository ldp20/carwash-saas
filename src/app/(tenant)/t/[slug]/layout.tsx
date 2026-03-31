import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { TenantProvider } from "@/context/TenantContext";
import TenantSidebar from "@/components/layout/TenantSidebar";
import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";

async function getTenantData(slug: string, userId: string) {
  const supabase = await createClient();

  const { data: tenantUser } = await supabase
    .from("tenant_users")
    .select("role, branch_id, tenants!inner(id, name, slug, status, plan_id, trial_ends_at, plans!inner(name, label))")
    .eq("user_id", userId)
    .eq("is_active", true)
    .single();

  if (!tenantUser) return null;

  const tenant = tenantUser.tenants as unknown as {
    id: string;
    name: string;
    slug: string;
    status: string;
    plan_id: string;
    trial_ends_at: string | null;
    plans: { name: string; label: string };
  };

  if (tenant.slug !== slug) return null;

  const { data: allModules } = await supabase
    .from("modules")
    .select("id, key, label")
    .order("sort_order");

  const { data: planModules } = await supabase
    .from("plan_modules")
    .select("module_id")
    .eq("plan_id", tenant.plan_id);

  const { data: overrides } = await supabase
    .from("tenant_modules")
    .select("module_id, enabled, overridden")
    .eq("tenant_id", tenant.id);

  const planModuleIds = new Set((planModules ?? []).map((pm) => pm.module_id));

  const modules = (allModules ?? []).map((mod) => {
    const override = overrides?.find((o) => o.module_id === mod.id);
    const inPlan = planModuleIds.has(mod.id);
    const enabled = override?.overridden ? override.enabled : inPlan;
    return { id: mod.id, key: mod.key, label: mod.label, enabled };
  });

  // Calculate days left in trial
  let trialDaysLeft: number | null = null;
  if (tenant.status === "trial" && tenant.trial_ends_at) {
    const now = new Date();
    const end = new Date(tenant.trial_ends_at);
    trialDaysLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  }

  return {
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      planName: tenant.plans.label,
      userRole: tenantUser.role,
      branchId: tenantUser.branch_id,
    },
    modules,
    trialDaysLeft,
  };
}

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const data = await getTenantData(params.slug, user.id);

  if (!data) notFound();

  if (data.tenant.status === "suspended") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-6">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Cuenta suspendida</h1>
          <p className="text-gray-500 text-sm mb-6">
            Tu cuenta fue suspendida por falta de pago. Activá tu plan para volver a acceder.
          </p>
          <Link
            href={`/t/${params.slug}/perfil`}
            className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-primary/90 transition-colors"
          >
            Activar plan ahora
          </Link>
        </div>
      </div>
    );
  }

  return (
    <TenantProvider tenant={data.tenant} modules={data.modules}>
      <div className="flex h-screen bg-gray-50 flex-col">
        {/* Trial banner */}
        {data.tenant.status === "trial" && data.trialDaysLeft !== null && (
          <div className={`flex-shrink-0 px-4 py-2.5 flex items-center justify-between text-sm ${
            data.trialDaysLeft <= 1
              ? "bg-red-600 text-white"
              : data.trialDaysLeft <= 2
              ? "bg-orange-500 text-white"
              : "bg-amber-400 text-amber-900"
          }`}>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 flex-shrink-0" />
              {data.trialDaysLeft === 0 ? (
                <span className="font-semibold">&#9888;&#65039; Tu período de prueba vence hoy. Activá tu plan para no perder el acceso.</span>
              ) : (
                <span>
                  <span className="font-semibold">Período de prueba:</span>{" "}
                  te quedan <span className="font-bold">{data.trialDaysLeft} día{data.trialDaysLeft !== 1 ? "s" : ""}</span> gratuito{data.trialDaysLeft !== 1 ? "s" : ""}.
                </span>
              )}
            </div>
            <Link
              href={`/t/${params.slug}/perfil`}
              className={`ml-4 flex-shrink-0 font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors ${
                data.trialDaysLeft <= 1
                  ? "bg-white text-red-600 hover:bg-red-50"
                  : data.trialDaysLeft <= 2
                  ? "bg-white text-orange-600 hover:bg-orange-50"
                  : "bg-amber-900/20 text-amber-900 hover:bg-amber-900/30"
              }`}
            >
              Activar plan →
            </Link>
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          <TenantSidebar />
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </TenantProvider>
  );
}
