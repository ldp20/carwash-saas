import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPaymentReminderEmail, sendSuspensionEmail } from "@/lib/email";

function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date();
  const results = { suspended: 0, reminded: 0, trial_expired: 0, errors: 0 };

  // ── 1. Suspend expired trials ──────────────────────────────────────────────
  const { data: expiredTrials } = await supabase
    .from("tenants")
    .select("id, name, email")
    .eq("status", "trial")
    .not("trial_ends_at", "is", null)
    .lt("trial_ends_at", now.toISOString());

  for (const tenant of expiredTrials ?? []) {
    try {
      await supabase.from("tenants").update({ status: "suspended" }).eq("id", tenant.id);
      await sendSuspensionEmail({
        email: tenant.email,
        ownerName: tenant.name,
        businessName: tenant.name,
      });
      results.trial_expired++;
      results.suspended++;
    } catch (err) {
      console.error(`Error suspending trial tenant ${tenant.id}:`, err);
      results.errors++;
    }
  }

  // ── 2. Trial reminders (1 day before expiry) ──────────────────────────────
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(now);
  dayAfter.setDate(dayAfter.getDate() + 2);

  const { data: trialsSoonExpiring } = await supabase
    .from("tenants")
    .select("id, name, email, trial_ends_at, plans(label)")
    .eq("status", "trial")
    .not("trial_ends_at", "is", null)
    .gte("trial_ends_at", tomorrow.toISOString())
    .lt("trial_ends_at", dayAfter.toISOString());

  for (const tenant of trialsSoonExpiring ?? []) {
    try {
      const planLabel = (tenant.plans as unknown as { label: string } | null)?.label ?? "Pro";
      await sendPaymentReminderEmail({
        email: tenant.email,
        ownerName: tenant.name,
        businessName: tenant.name,
        planLabel,
        nextPaymentAt: tenant.trial_ends_at as string,
        daysLeft: 1,
      });
      results.reminded++;
    } catch (err) {
      console.error(`Error sending trial reminder to ${tenant.id}:`, err);
      results.errors++;
    }
  }

  // ── 3. Active tenants billing reminders ───────────────────────────────────
  const { data: tenants } = await supabase
    .from("tenants")
    .select("id, name, email, status, next_payment_at, plans(label)")
    .eq("status", "active")
    .not("next_payment_at", "is", null);

  for (const tenant of tenants ?? []) {
    try {
      const paymentDate = new Date(tenant.next_payment_at as string);
      const daysLeft = daysBetween(now, paymentDate);
      const planLabel = (tenant.plans as unknown as { label: string } | null)?.label ?? "Pro";

      const { data: ownerTU } = await supabase
        .from("tenant_users")
        .select("profiles(full_name)")
        .eq("tenant_id", tenant.id)
        .eq("role", "owner")
        .eq("is_active", true)
        .single();

      const ownerName = (ownerTU?.profiles as unknown as { full_name: string } | null)?.full_name ?? tenant.name;

      if (daysLeft < -3) {
        await supabase.from("tenants").update({ status: "suspended" }).eq("id", tenant.id);
        await sendSuspensionEmail({ email: tenant.email, ownerName, businessName: tenant.name });
        results.suspended++;
        continue;
      }

      if ([7, 3, 1, 0].includes(daysLeft)) {
        await sendPaymentReminderEmail({
          email: tenant.email,
          ownerName,
          businessName: tenant.name,
          planLabel,
          nextPaymentAt: tenant.next_payment_at as string,
          daysLeft,
        });
        results.reminded++;
      }
    } catch (err) {
      console.error(`Error procesando tenant ${tenant.id}:`, err);
      results.errors++;
    }
  }

  console.log(`[CRON billing] Trials expirados: ${results.trial_expired} | Suspendidos: ${results.suspended} | Recordatorios: ${results.reminded} | Errores: ${results.errors}`);
  return NextResponse.json({ ...results, processed: (tenants?.length ?? 0) + (expiredTrials?.length ?? 0) });
}
