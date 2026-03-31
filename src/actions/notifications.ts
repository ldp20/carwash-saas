"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { DEFAULT_TEMPLATE } from "@/lib/notifications";
import type { NotificationChannel, NotificationSetting } from "@/lib/notifications";

// Re-export types so consumers can import from one place
export type { NotificationChannel, NotificationSetting };

export async function getNotificationSettings(tenantId: string): Promise<NotificationSetting[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notification_settings")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("channel");

  return (data as NotificationSetting[]) ?? [];
}

export async function upsertNotificationSetting(setting: NotificationSetting) {
  const supabase = await createClient();

  const { error } = await supabase.from("notification_settings").upsert(
    {
      tenant_id: setting.tenant_id,
      channel: setting.channel,
      enabled: setting.enabled,
      auto_send: setting.auto_send,
      api_key: setting.api_key || null,
      api_secret: setting.api_secret || null,
      from_value: setting.from_value || null,
      template: setting.template || DEFAULT_TEMPLATE,
    },
    { onConflict: "tenant_id,channel" }
  );

  if (error) return { error: error.message };

  revalidatePath(`/t/[slug]/notificaciones`, "page");
  return { success: true };
}

export async function getNotificationLogs(tenantId: string, limit = 50) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notification_logs")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("sent_at", { ascending: false })
    .limit(limit);

  return data ?? [];
}

export async function getEnabledChannels(
  tenantId: string
): Promise<{ channel: NotificationChannel; auto_send: boolean }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notification_settings")
    .select("channel, auto_send")
    .eq("tenant_id", tenantId)
    .eq("enabled", true);

  return (data as { channel: NotificationChannel; auto_send: boolean }[]) ?? [];
}
