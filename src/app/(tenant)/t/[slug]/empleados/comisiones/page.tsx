import { createClient } from "@/lib/supabase/server";
import { getCommissionReport } from "@/actions/comisiones";
import ModuleGuard from "@/components/layout/ModuleGuard";
import ComisionesReporte from "./_components/ComisionesReporte";

export default async function ComisionesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ month?: string; year?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();

  const now = new Date();
  const month = parseInt(sp.month ?? String(now.getMonth() + 1));
  const year = parseInt(sp.year ?? String(now.getFullYear()));

  const { data: tenant } = await supabase
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .single();

  if (!tenant) return <div>Tenant no encontrado</div>;

  const report = await getCommissionReport(tenant.id, month, year);

  return (
    <ModuleGuard moduleKey="empleados">
      <div className="p-8">
        <ComisionesReporte
          report={report}
          tenantId={tenant.id}
          slug={slug}
          month={month}
          year={year}
        />
      </div>
    </ModuleGuard>
  );
}
