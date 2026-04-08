import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import ServiciosClient from "./_components/ServiciosClient";

export default async function ServiciosPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase
    .from("tenant_users")
    .select("tenant_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();
  if (!tu) return null;

  const [servicesRes, combosRes] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, duration_min, is_active, service_prices(vehicle_type_id, price, vehicle_types(name))")
      .eq("tenant_id", tu.tenant_id)
      .order("name"),
    supabase
      .from("combos")
      .select("id, name, price")
      .eq("tenant_id", tu.tenant_id)
      .eq("is_active", true)
      .order("name"),
  ]);

  return (
    <ModuleGuard moduleKey="servicios">
      <div className="p-8">
        <ServiciosClient
          tenantId={tu.tenant_id}
          slug={params.slug}
          services={servicesRes.data ?? []}
          combos={combosRes.data ?? []}
        />
      </div>
    </ModuleGuard>
  );
}
