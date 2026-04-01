import { createClient } from "@/lib/supabase/server";
import { Settings } from "lucide-react";
import VehicleTypesManager from "./_components/VehicleTypesManager";
import FiscalConfigForm from "./_components/FiscalConfigForm";

export default async function ConfiguracionPage({
  params,
}: {
  params: { slug: string };
}) {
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

  const [vtRes, fcRes] = await Promise.all([
    supabase
      .from("vehicle_types")
      .select("id, name, icon, sort_order")
      .eq("tenant_id", tu.tenant_id)
      .order("sort_order"),
    supabase
      .from("fiscal_config")
      .select("*")
      .eq("tenant_id", tu.tenant_id)
      .maybeSingle(),
  ]);

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Settings className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
          <p className="text-sm text-gray-500">Tipos de vehículo y datos fiscales</p>
        </div>
      </div>

      <div className="space-y-8">
        <VehicleTypesManager
          tenantId={tu.tenant_id}
          slug={params.slug}
          initialTypes={vtRes.data ?? []}
        />
        <FiscalConfigForm
          tenantId={tu.tenant_id}
          slug={params.slug}
          initial={fcRes.data ?? {}}
        />
      </div>
    </div>
  );
}
