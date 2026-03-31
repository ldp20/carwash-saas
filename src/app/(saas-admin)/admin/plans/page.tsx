import { createClient } from "@/lib/supabase/server";
import PlanModuleEditor from "./_components/PlanModuleEditor";

export default async function PlansPage() {
  const supabase = await createClient();

  const [plansRes, allModulesRes] = await Promise.all([
    supabase
      .from("plans")
      .select("*, plan_modules(module_id)")
      .order("price_monthly"),
    supabase
      .from("modules")
      .select("id, key, label, description, sort_order")
      .order("sort_order"),
  ]);

  const plans = plansRes.data ?? [];
  const allModules = allModulesRes.data ?? [];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Planes</h1>
        <p className="text-gray-500 text-sm mt-1">
          Activá o desactivá módulos por plan. Los cambios afectan a todos los clientes con ese plan.
        </p>
      </div>

      <PlanModuleEditor plans={plans} allModules={allModules} />
    </div>
  );
}
