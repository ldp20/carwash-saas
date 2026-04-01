import { createClient } from "@/lib/supabase/server";
import { getPromotions } from "@/actions/promociones";
import PromocionesClient from "./_components/PromocionesClient";

export const dynamic = "force-dynamic";

export default async function PromocionesPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: tu } = await supabase
    .from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const [promotions, customersRes, modulesRes] = await Promise.all([
    getPromotions(tu.tenant_id),
    supabase.from("customers").select("id, full_name, phone, email")
      .eq("tenant_id", tu.tenant_id).order("full_name"),
    supabase.from("tenant_modules").select("module_key")
      .eq("tenant_id", tu.tenant_id),
  ]);

  const activeModules = (modulesRes.data ?? []).map((m) => m.module_key);
  const hasNotifications = activeModules.includes("notificaciones");

  return (
    <div className="p-8 max-w-3xl">
      <PromocionesClient
        tenantId={tu.tenant_id}
        slug={params.slug}
        promotions={promotions}
        customers={customersRes.data ?? []}
        hasNotifications={hasNotifications}
      />
    </div>
  );
}
