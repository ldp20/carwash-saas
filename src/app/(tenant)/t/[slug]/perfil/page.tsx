import { createClient } from "@/lib/supabase/server";
import { getProfile, getTenantBillingInfo, getTenantPaymentHistory, getAllPlans } from "@/actions/profile";
import { UserCircle } from "lucide-react";
import { redirect } from "next/navigation";
import ProfileForm   from "@/components/profile/ProfileForm";
import PlanSection   from "@/components/profile/PlanSection";
import PaymentHistory from "@/components/profile/PaymentHistory";

export default async function PerfilPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase  = await createClient();

  const profile = await getProfile();
  if (!profile) redirect("/login");

  // Tenant info
  const { data: tenantUser } = await supabase
    .from("tenant_users")
    .select("role, tenant_id, tenants(name)")
    .eq("user_id", profile.id)
    .eq("is_active", true)
    .single();

  const role         = tenantUser?.role ?? "";
  const tenantId     = tenantUser?.tenant_id ?? "";
  const businessName = (tenantUser?.tenants as unknown as { name: string } | null)?.name ?? "";

  // Solo el owner ve plan y pagos
  const isOwner = role === "owner";

  const [billing, payments, allPlans] = await Promise.all([
    isOwner ? getTenantBillingInfo(tenantId) : Promise.resolve(null),
    isOwner ? getTenantPaymentHistory(tenantId) : Promise.resolve([]),
    isOwner ? getAllPlans() : Promise.resolve([]),
  ]);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <UserCircle className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mi perfil</h1>
          <p className="text-sm text-gray-500">Gestioná tu información personal, plan y pagos</p>
        </div>
      </div>

      <div className="space-y-6 max-w-2xl">
        {/* Datos personales + contraseña */}
        <ProfileForm
          profile={{ ...profile, userRole: role, businessName }}
          slug={slug}
        />

        {/* Plan y facturación — solo owners */}
        {isOwner && billing && (
          <PlanSection
            billing={billing}
            allPlans={allPlans}
            tenantId={tenantId}
            slug={slug}
          />
        )}

        {/* Historial de pagos — solo owners */}
        {isOwner && (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <PaymentHistory payments={payments as any} />
        )}
      </div>
    </div>
  );
}
