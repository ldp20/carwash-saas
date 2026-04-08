import ModuleGuard from "@/components/layout/ModuleGuard";
import { createClient } from "@/lib/supabase/server";
import AgendaClient from "./_components/AgendaClient";

export const dynamic = "force-dynamic";

export default async function AgendaPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tu } = await supabase
    .from("tenant_users").select("tenant_id")
    .eq("user_id", user.id).eq("is_active", true).single();
  if (!tu) return null;

  const today = new Date().toISOString().slice(0, 10);
  const start = new Date(today + "T00:00:00");
  const end   = new Date(today + "T23:59:59");

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*, customers(full_name), vehicle_types(name), employees(full_name)")
    .eq("tenant_id", tu.tenant_id)
    .gte("scheduled_at", start.toISOString())
    .lte("scheduled_at", end.toISOString())
    .order("scheduled_at");

  return (
    <ModuleGuard moduleKey="agenda">
      <AgendaClient
        slug={params.slug}
        initialAppointments={(appointments as never) ?? []}
        initialDate={today}
      />
    </ModuleGuard>
  );
}
