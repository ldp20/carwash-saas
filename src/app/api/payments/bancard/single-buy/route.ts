/**
 * POST /api/payments/bancard/single-buy
 *
 * Recibe los datos del formulario de registro, crea un payment_intent
 * y genera una solicitud de pago en Bancard vPOS.
 *
 * Body: { plan_id, business_name, owner_name, email, phone, password, amount }
 * Response: { paymentIntentId, processId } — processId se usa para el iframe de Bancard
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSingleBuy } from "@/lib/bancard";
import { encryptPassword } from "@/lib/crypto";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { plan_id, business_name, owner_name, email, phone, password, amount } = body;

    // Validaciones básicas
    if (!plan_id || !business_name || !owner_name || !email || !password || !amount) {
      return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Verificar que el email no esté en uso
    const { data: existingUsers } = await adminSupabase.auth.admin.listUsers();
    const emailTaken = existingUsers?.users?.some(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );
    if (emailTaken) {
      return NextResponse.json(
        { error: "Este email ya tiene una cuenta registrada" },
        { status: 409 }
      );
    }

    // Verificar que el plan exista
    const { data: plan } = await adminSupabase
      .from("plans")
      .select("id, label")
      .eq("id", plan_id)
      .single();
    if (!plan) {
      return NextResponse.json({ error: "Plan no válido" }, { status: 400 });
    }

    // Generar shop_process_id único (7 dígitos)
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

    // Encriptar contraseña
    const encryptedPassword = encryptPassword(password);

    // Crear payment_intent en DB
    const { data: intent, error: intentError } = await adminSupabase
      .from("payment_intents")
      .insert({
        shop_process_id:    shopProcessId,
        plan_id,
        business_name,
        owner_name,
        email,
        phone:              phone || null,
        encrypted_password: encryptedPassword,
        amount:             Math.round(amount),
        status:             "pending",
      })
      .select()
      .single();

    if (intentError || !intent) {
      console.error("Error creando payment_intent:", intentError);
      return NextResponse.json(
        { error: "Error interno al crear la solicitud de pago" },
        { status: 500 }
      );
    }

    // Modo bypass: saltar Bancard y simular pago aprobado
    if (process.env.BANCARD_BYPASS === "true") {
      await adminSupabase
        .from("payment_intents")
        .update({ status: "processing", bancard_process_id: "BYPASS" })
        .eq("id", intent.id);

      return NextResponse.json({
        paymentIntentId: intent.id,
        processId:       "BYPASS",
      });
    }

    // Crear pago en Bancard
    const bancardRes = await createSingleBuy({
      shopProcessId,
      amountGs:    Math.round(amount),
      description: `Suscripción CarWash SaaS — Plan ${plan.label}`,
      returnUrl:   `${APP_URL}/checkout/${intent.id}/success`,
      cancelUrl:   `${APP_URL}/checkout/${intent.id}/cancel`,
    });

    if (bancardRes.status !== "success" || !bancardRes.process_id) {
      // Marcar intent como fallido y retornar error
      await adminSupabase
        .from("payment_intents")
        .update({ status: "rejected" })
        .eq("id", intent.id);

      const msg =
        bancardRes.messages?.[0]?.dsc ?? "Bancard rechazó la solicitud de pago";
      return NextResponse.json({ error: msg }, { status: 422 });
    }

    // Guardar el process_id de Bancard en el intent
    await adminSupabase
      .from("payment_intents")
      .update({
        bancard_process_id: bancardRes.process_id,
        status:             "processing",
      })
      .eq("id", intent.id);

    return NextResponse.json({
      paymentIntentId: intent.id,
      processId:       bancardRes.process_id,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Error en single-buy route:", err);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "development" ? msg : "Error interno del servidor" },
      { status: 500 }
    );
  }
}
