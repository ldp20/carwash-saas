import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";

export default async function SucursalesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase.from("tenant_users").select("tenant_id").eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const { data: branches } = await supabase
    .from("branches")
    .select("*")
    .eq("tenant_id", tu.tenant_id)
    .order("name");

  return (
    <ModuleGuard moduleKey="sucursales">
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Sucursales</h1>
        <div className="grid grid-cols-3 gap-4">
          {branches?.map((b) => (
            <div key={b.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <h2 className="font-semibold text-gray-900">{b.name}</h2>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${b.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {b.is_active ? "Activa" : "Inactiva"}
                </span>
              </div>
              {b.address && <p className="text-sm text-gray-500">{b.address}</p>}
              {b.phone && <p className="text-sm text-gray-400 mt-1">{b.phone}</p>}
            </div>
          ))}
          {(!branches || branches.length === 0) && (
            <div className="col-span-3 text-center py-12 text-gray-400 text-sm">No hay sucursales configuradas.</div>
          )}
        </div>
      </div>
    </ModuleGuard>
  );
}
