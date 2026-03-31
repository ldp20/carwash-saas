/**
 * GET /api/public/plans
 * Devuelve los planes disponibles para la página de registro (sin auth).
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const adminSupabase = createAdminClient();

  const { data: plans, error } = await adminSupabase
    .from("plans")
    .select("id, name, label, price_monthly")
    .order("price_monthly");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ plans: plans ?? [] });
}
