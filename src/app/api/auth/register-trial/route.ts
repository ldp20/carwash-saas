import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { provisionTenant } from "@/lib/provisioning";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const { business_name, owner_name, email, phone, password, plan_id } = await req.json();

    if (!business_name || !owner_name || !email || !password || !plan_id) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Check email not already registered
    const { data: existingProfile } = await adminSupabase
      .from("tenants")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (existingProfile) {
      return NextResponse.json({ error: "Ya existe una cuenta con ese email" }, { status: 409 });
    }

    // Verify plan exists
    const { data: plan } = await adminSupabase
      .from("plans")
      .select("id, label")
      .eq("id", plan_id)
      .single();
    if (!plan) {
      return NextResponse.json({ error: "Plan no válido" }, { status: 400 });
    }

    // trial_ends_at = now + 3 days
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 3);

    // Provision tenant in trial mode
    const result = await provisionTenant({
      businessName: business_name,
      ownerName: owner_name,
      email,
      phone: phone || null,
      password,
      planId: plan_id,
      status: "trial",
      trialEndsAt: trialEndsAt.toISOString(),
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Send welcome email (non-blocking)
    sendWelcomeEmail({
      email,
      ownerName: owner_name,
      businessName: business_name,
      planLabel: (plan as { label: string }).label,
      slug: result.slug,
    }).catch(console.error);

    return NextResponse.json({ slug: result.slug, email });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Error en register-trial:", err);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "development" ? msg : "Error interno del servidor" },
      { status: 500 }
    );
  }
}
