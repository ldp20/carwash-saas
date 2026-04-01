"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type Promotion = {
  id: string;
  name: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_amount: number | null;
  valid_from: string | null;
  valid_to: string | null;
  is_active: boolean;
  created_at: string;
};

export async function getPromotions(tenantId: string): Promise<Promotion[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("promotions")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });
  return (data as Promotion[]) ?? [];
}

export async function createPromotion(tenantId: string, slug: string, data: {
  name: string;
  description?: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_amount?: number;
  valid_from?: string;
  valid_to?: string;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("promotions").insert({
    tenant_id:      tenantId,
    name:           data.name,
    description:    data.description || null,
    discount_type:  data.discount_type,
    discount_value: data.discount_value,
    min_amount:     data.min_amount || null,
    valid_from:     data.valid_from || null,
    valid_to:       data.valid_to || null,
    is_active:      true,
  });
  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/promociones`);
  return { success: true };
}

export async function togglePromotion(id: string, isActive: boolean, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("promotions").update({ is_active: !isActive }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/promociones`);
  return { success: true };
}

export async function deletePromotion(id: string, slug: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("promotions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/t/${slug}/promociones`);
  return { success: true };
}

export async function sendPromotion(data: {
  tenantId: string;
  promotionId: string;
  channel: "whatsapp" | "email" | "sms";
  recipients: { customerId?: string; recipient: string }[];
  message: string;
}) {
  const supabase = await createClient();

  // Log envíos
  const sends = data.recipients.map((r) => ({
    tenant_id:    data.tenantId,
    promotion_id: data.promotionId,
    customer_id:  r.customerId ?? null,
    channel:      data.channel,
    recipient:    r.recipient,
    status:       "sent",
  }));

  await supabase.from("promotion_sends").insert(sends);

  // Enviar via API de notificaciones existente
  let sent = 0;
  let failed = 0;
  for (const r of data.recipients) {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/notifications/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId:  data.tenantId,
          channel:   data.channel,
          recipient: r.recipient,
          message:   data.message,
        }),
      });
      if (res.ok) sent++; else failed++;
    } catch {
      failed++;
    }
  }

  return { success: true, sent, failed };
}
