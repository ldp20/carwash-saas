/**
 * GET /api/payments/bancard/confirm?piid={paymentIntentId}
 *
 * Verifica con Bancard el resultado del pago y, si fue aprobado,
 * provisionea el tenant y devuelve el slug para redirigir al usuario.
 *
 * Llamado desde la página /checkout/[id]/success (Server Component).
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSingleBuyConfirmation } from "@/lib/bancard";
import { decryptPassword } from "@/lib/crypto";
import { provisionTenant } from "@/lib/provisioning";
import { sendWelcomeEmail } from "@/lib/email";

export async function GET(req: NextRequest) {
  const piid = req.nextUrl.searchParams.get("piid");

  if (!piid) {
    return NextResponse.json({ error: "Falta el ID del intento de pago" }, { status: 400 });
  }

  const adminSupabase = createAdminClient();

  // Buscar el payment_intent
  const { data: intent, error: intentError } = await adminSupabase
    .from("payment_intents")
    .select("*")
    .eq("id", piid)
    .single();

  if (intentError || !intent) {
    return NextResponse.json({ error: "Intento de pago no encontrado" }, { status: 404 });
  }

  // Si ya fue procesado, devolver el tenant directamente
  if (intent.status === "approved" && intent.tenant_id) {
    const { data: tenant } = await adminSupabase
      .from("tenants")
      .select("slug")
      .eq("id", intent.tenant_id)
      .single();
    return NextResponse.json({ status: "approved", slug: tenant?.slug, email: intent.email });
  }

  if (intent.status === "rejected" || intent.status === "cancelled") {
    return NextResponse.json({ status: intent.status });
  }

  if (intent.status === "expired") {
    return NextResponse.json({ status: "expired" });
  }

  // Verificar expiración
  if (new Date(intent.expires_at) < new Date()) {
    await adminSupabase
      .from("payment_intents")
      .update({ status: "expired" })
      .eq("id", piid);
    return NextResponse.json({ status: "expired" });
  }

  // Modo bypass: aprobar directamente sin consultar Bancard
  if (process.env.BANCARD_BYPASS === "true") {
    const meta = intent.metadata as Record<string, string> | null;
    const isPlanChange = meta?.type === "plan_change" || meta?.type === "trial_activation";

    if (isPlanChange) {
      // Cambio de plan: actualizar plan y renovar fecha de pago
      const nextPayment = new Date();
      nextPayment.setMonth(nextPayment.getMonth() + 1);
      await adminSupabase
        .from("tenants")
        .update({
          plan_id: intent.plan_id,
          status: "active",
          last_paid_at: new Date().toISOString(),
          next_payment_at: nextPayment.toISOString(),
          trial_ends_at: null,
        })
        .eq("id", intent.tenant_id);
      await adminSupabase
        .from("payment_intents")
        .update({ status: "approved", processed_at: new Date().toISOString() })
        .eq("id", piid);
      const { data: tenant } = await adminSupabase.from("tenants").select("slug").eq("id", intent.tenant_id).single();
      return NextResponse.json({ status: "approved", slug: tenant?.slug, email: intent.email });
    }

    const password = decryptPassword(intent.encrypted_password);
    const result = await provisionTenant({
      businessName: intent.business_name,
      ownerName:    intent.owner_name,
      email:        intent.email,
      phone:        intent.phone,
      password,
      planId:       intent.plan_id,
      status:       "active",
    });

    if (!result.success) {
      return NextResponse.json({ status: "provisioning_error", error: result.error }, { status: 500 });
    }

    await adminSupabase
      .from("payment_intents")
      .update({ status: "approved", tenant_id: result.tenantId, processed_at: new Date().toISOString() })
      .eq("id", piid);

    // Email de bienvenida
    const { data: plan } = await adminSupabase.from("plans").select("label").eq("id", intent.plan_id).single();
    sendWelcomeEmail({
      email:        intent.email,
      ownerName:    intent.owner_name,
      businessName: intent.business_name,
      planLabel:    (plan as { label: string } | null)?.label ?? "Pro",
      slug:         result.slug,
    }).catch(console.error);

    return NextResponse.json({ status: "approved", slug: result.slug, email: intent.email });
  }

  // Consultar confirmación en Bancard
  const confirmation = await getSingleBuyConfirmation(intent.shop_process_id);

  if (confirmation.status === "error" || !confirmation.confirmation) {
    // Bancard aún no tiene confirmación — pago pendiente
    return NextResponse.json({ status: "pending" });
  }

  const conf = confirmation.confirmation;

  // Pago rechazado
  if (conf.response !== "S") {
    await adminSupabase
      .from("payment_intents")
      .update({
        status:       "rejected",
        metadata:     conf,
        processed_at: new Date().toISOString(),
      })
      .eq("id", piid);
    return NextResponse.json({
      status: "rejected",
      reason: conf.response_description,
    });
  }

  // ✅ Pago aprobado — verificar si es cambio de plan o nuevo tenant
  const meta = intent.metadata as Record<string, string> | null;
  if (meta?.type === "plan_change" || meta?.type === "trial_activation") {
    const nextPayment = new Date();
    nextPayment.setMonth(nextPayment.getMonth() + 1);
    await adminSupabase
      .from("tenants")
      .update({
        plan_id: intent.plan_id,
        status: "active",
        last_paid_at: new Date().toISOString(),
        next_payment_at: nextPayment.toISOString(),
        trial_ends_at: null,
      })
      .eq("id", intent.tenant_id);
    await adminSupabase
      .from("payment_intents")
      .update({ status: "approved", metadata: conf, processed_at: new Date().toISOString() })
      .eq("id", piid);
    const { data: tenant } = await adminSupabase.from("tenants").select("slug").eq("id", intent.tenant_id).single();
    return NextResponse.json({ status: "approved", slug: tenant?.slug, email: intent.email });
  }

  const password = decryptPassword(intent.encrypted_password);

  const result = await provisionTenant({
    businessName: intent.business_name,
    ownerName:    intent.owner_name,
    email:        intent.email,
    phone:        intent.phone,
    password,
    planId:       intent.plan_id,
    status:       "active",
  });

  if (!result.success) {
    console.error("Error provisionando tenant:", result.error);
    // No marcar como rechazado — el pago SÍ fue aprobado, hay que recuperar
    return NextResponse.json(
      { status: "provisioning_error", error: result.error },
      { status: 500 }
    );
  }

  // Marcar intent como aprobado
  await adminSupabase
    .from("payment_intents")
    .update({
      status:       "approved",
      tenant_id:    result.tenantId,
      metadata:     conf,
      processed_at: new Date().toISOString(),
    })
    .eq("id", piid);

  // Email de bienvenida (sin bloquear la respuesta)
  const { data: planData } = await adminSupabase.from("plans").select("label").eq("id", intent.plan_id).single();
  sendWelcomeEmail({
    email:        intent.email,
    ownerName:    intent.owner_name,
    businessName: intent.business_name,
    planLabel:    (planData as { label: string } | null)?.label ?? "Pro",
    slug:         result.slug,
  }).catch(console.error);

  return NextResponse.json({
    status: "approved",
    slug:   result.slug,
    email:  intent.email,
  });
}
