import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import { getEmployeeCommissions } from "@/actions/comisiones";
import EmpleadosClient from "./_components/EmpleadosClient";

export default async function EmpleadosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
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

  const [employeesRes, commissions, branchesRes] = await Promise.all([
    supabase
      .from("employees")
      .select("*, branches(name)")
      .eq("tenant_id", tu.tenant_id)
      .order("full_name"),
    getEmployeeCommissions(tu.tenant_id),
    supabase
      .from("branches")
      .select("id, name")
      .eq("tenant_id", tu.tenant_id)
      .eq("is_active", true)
      .order("name"),
  ]);

  const employees = (employeesRes.data ?? []).map((e) => ({
    ...e,
    branches: e.branches as unknown as { name: string } | null,
  }));

  return (
    <ModuleGuard moduleKey="empleados">
      <div className="p-8">
        <EmpleadosClient
          tenantId={tu.tenant_id}
          slug={slug}
          employees={employees}
          commissions={commissions}
          branches={branchesRes.data ?? []}
        />
      </div>
    </ModuleGuard>
  );
}
