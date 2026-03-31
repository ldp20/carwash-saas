import { createClient } from "@/lib/supabase/server";
import { getSuppliers } from "@/actions/contabilidad";
import NuevaCompraForm from "../_components/NuevaCompraForm";

export default async function NuevaCompraPage({ params }: { params: { slug: string } }) {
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

  const [suppliers, productsRes] = await Promise.all([
    getSuppliers(),
    supabase
      .from("products")
      .select("id, name, unit, cost_price")
      .eq("tenant_id", tu.tenant_id)
      .eq("is_active", true)
      .order("name"),
  ]);

  return (
    <NuevaCompraForm
      slug={params.slug}
      suppliers={suppliers}
      products={productsRes.data ?? []}
    />
  );
}
