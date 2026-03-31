/**
 * POST /api/payments/bancard/plan-change
 *
 * Inicia un pago de cambio de plan para un tenant existente.
 * No requiere contraseña (el usuario ya está autenticado).
 * Al confirmarse el pago, el confirm route actualiza el plan y next_payment_at.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSingleBuy } from "@/lib/bancard";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

    const { tenant_id, plan_id } = await req.json();
    if (!tenant_id || !plan_id) {
      return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });
    }

    // Verificar que el usuario es owner del tenant
    const { data: tu } = await supabase
      .from("tenant_users")
      .select("role")
      .eq("tenant_id", tenant_id)
      .eq("user_id", user.id)
      .eq("is_active", true)
      .single();

    if (!tu || tu.role !== "owner") {
      return NextResponse.json({ error: "Solo el dueño puede cambiar el plan" }, { status: 403 });
    }

    const adminSupabase = createAdminClient();

    // Datos del plan nuevo
    const { data: plan } = await adminSupabase
      .from("plans")
      .select("id, label, price_monthly")
      .eq("id", plan_id)
      .single();

    if (!plan) return NextResponse.json({ error: "Plan no válido" }, { status: 400 });

    // Datos del tenant
    const { data: tenant } = await adminSupabase
      .from("tenants")
      .select("name, email, slug")
      .eq("id", tenant_id)
      .single();

    if (!tenant) return NextResponse.json({ error: "Tenant no encontrado" }, { status: 404 });

    // Generar shop_process_id único
    let shopProcessId: number;
    let attempts = 0;
    do {
      shopProcessId = Math.floor(1000000 + Math.random() * 9000000);
      const { data: existing } = await adminSupabase
        .from("payment_intents")
        .select("id")
        .eq("shop_process_id", shopProcessId)
        .single();
      if (!existing) break;
      attempts++;
    } while (attempts < 5);

    const amount = Math.round(plan.price_monthly as number);

    // Crear payment_intent con metadata de cambio de plan
    const { data: intent, error: intentError } = await adminSupabase
      .from("payment_intents")
      .insert({
        shop_process_id:    shopProcessId,
        plan_id,
        business_name:      tenant.name,
        owner_name:         user.user_metadata?.full_name ?? tenant.name,
        email:              tenant.email,
        encrypted_password: "PLAN_CHANGE", // no se necesita
        amount,
        status:             "pending",
        tenant_id,          // ya existe el tenant
        metadata:           { type: "plan_change", tenant_id, new_plan_id: plan_id, slug: tenant.slug },
      })
      .select()
      .single();

    if (intentError || !intent) {
      return NextResponse.json({ error: "Error interno al crear solicitud" }, { status: 500 });
    }

    // Modo bypass
    if (process.env.BANCARD_BYPASS === "true") {
      await adminSupabase
        .from("payment_intents")
        .update({ status: "processing", bancard_process_id: "BYPASS" })
        .eq("id", intent.id);
      return NextResponse.json({ paymentIntentId: intent.id, processId: "BYPASS" });
    }

    // Llamada a Bancard
    const bancardRes = await createSingleBuy({
      shopProcessId,
      amountGs:    amount,
      description: `Suscripción CarWash SaaS — Plan ${plan.label}`,
      returnUrl:   `${APP_URL}/checkout/${intent.id}/success`,
      cancelUrl:   `${APP_URL}/checkout/${intent.id}/cancel`,
    });

    if (bancardRes.status !== "success" || !bancardRes.process_id) {
      await adminSupabase.from("payment_intents").update({ status: "rejected" }).eq("id", intent.id);
      return NextResponse.json(
        { error: bancardRes.messages?.[0]?.dsc ?? "Bancard rechazó la solicitud" },
        { status: 422 }
      );
    }

    await adminSupabase
      .from("payment_intents")
      .update({ status: "processing", bancard_process_id: bancardRes.process_id })
      .eq("id", intent.id);

    return NextResponse.json({ paymentIntentId: intent.id, processId: bancardRes.process_id });

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Error en plan-change route:", err);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "development" ? msg : "Error interno del servidor" },
      { status: 500 }
    );
  }
}
