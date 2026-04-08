"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ─── Tipos de vehículo ────────────────────────────────────────────────────────

export async function createVehicleType(tenantId: string, slug: string, data: {
  name: string;
  icon: string;
}) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("vehicle_types")
    .select("sort_order")
    .eq("tenant_id", tenantId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .single();

  const nextOrder = (existing?.sort_order ?? 0) + 1;

  const { error } = await supabase.from("vehicle_types").insert({
    tenant_id:  tenantId,
    name:       data.name,
    icon:       data.icon || null,
    sort_order: nextOrder,
  });

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/configuracion`);
  return { success: true };
}

export async function deleteVehicleType(id: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("vehicle_types").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/configuracion`);
  return { success: true };
}

// ─── Configuración fiscal ─────────────────────────────────────────────────────

export type FiscalConfig = {
  razon_social: string;
  ruc: string;
  direccion: string;
  telefono: string;
  email: string;
  timbrado: string;
  fecha_inicio_timbrado: string;
  fecha_fin_timbrado: string;
  establecimiento: string;
  punto_expedicion: string;
  numero_desde: number;
  numero_hasta: number;
  ekuatia_api_key: string;
};

export async function saveFiscalConfig(tenantId: string, slug: string, data: FiscalConfig) {
  const supabase = await createClient();

  const { error } = await supabase.from("fiscal_config").upsert(
    {
      tenant_id:             tenantId,
      razon_social:          data.razon_social || null,
      ruc:                   data.ruc || null,
      direccion:             data.direccion || null,
      telefono:              data.telefono || null,
      email:                 data.email || null,
      timbrado:              data.timbrado || null,
      fecha_inicio_timbrado: data.fecha_inicio_timbrado || null,
      fecha_fin_timbrado:    data.fecha_fin_timbrado || null,
      establecimiento:       data.establecimiento || "001",
      punto_expedicion:      data.punto_expedicion || "001",
      numero_desde:          data.numero_desde || 1,
      numero_hasta:          data.numero_hasta || 999999,
      ekuatia_api_key:       data.ekuatia_api_key || null,
      updated_at:            new Date().toISOString(),
    },
    { onConflict: "tenant_id" }
  );

  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/configuracion`);
  return { success: true };
}
