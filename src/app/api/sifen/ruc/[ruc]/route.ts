import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const EKUATIA_HOST = "https://api-ekuatia.neosystem.com.py";

export async function GET(
  _req: NextRequest,
  { params }: { params: { ruc: string } }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { data: tu } = await supabase
    .from("tenant_users")
    .select("tenant_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();
  if (!tu) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { data: fc } = await supabase
    .from("fiscal_config")
    .select("ekuatia_api_key")
    .eq("tenant_id", tu.tenant_id)
    .single();

  if (!fc?.ekuatia_api_key) {
    return NextResponse.json({ error: "API key no configurada" }, { status: 400 });
  }

  // Strip DV if present (ekuatia expects RUC without DV)
  const rucNum = params.ruc.split("-")[0].trim();

  const res = await fetch(`${EKUATIA_HOST}/api/sifen/ruc/${rucNum}`, {
    headers: {
      "X-API-Key": fc.ekuatia_api_key,
      "Accept":    "application/json",
    },
  });

  const data = await res.json();

  if (!res.ok || !data.exito) {
    return NextResponse.json(
      { error: data.resultadoMensaje ?? "RUC no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ruc:         data.ruc,
    razonSocial: data.razonSocial,
    estado:      data.estadoCodigo,
    activo:      data.estadoCodigo === "ACTIVO",
  });
}
