"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createCombo(tenantId: string, slug: string, data: {
  name: string;
  price: number;
  serviceIds: string[];
}) {
  const supabase = await createClient();

  const { data: combo, error } = await supabase
    .from("combos")
    .insert({ tenant_id: tenantId, name: data.name, price: data.price, is_active: true })
    .select("id")
    .single();

  if (error || !combo) return { error: error?.message ?? "Error al crear combo" };

  if (data.serviceIds.length > 0) {
    const { error: linkError } = await supabase.from("combo_services").insert(
      data.serviceIds.map((sid) => ({ combo_id: combo.id, service_id: sid }))
    );
    if (linkError) return { error: linkError.message };
  }

  revalidatePath(`/t/${slug}/servicios`);
  return { success: true };
}

export async function toggleServiceActive(serviceId: string, isActive: boolean, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({ is_active: !isActive })
    .eq("id", serviceId);

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/servicios`);
  return { success: true };
}
