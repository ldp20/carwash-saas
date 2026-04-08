import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const EKUATIA_HOST = "https://api-ekuatia.neosystem.com.py";

export async function GET(
  req: NextRequest,
  { params }: { params: { cdc: string } }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  // Verify this CDC belongs to the user's tenant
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

  const pdfRes = await fetch(
    `${EKUATIA_HOST}/api/sifen/de/${params.cdc}/kude.pdf`,
    {
      headers: {
        "X-API-Key": fc.ekuatia_api_key,
        "Accept":    "application/pdf",
      },
    }
  );

  if (!pdfRes.ok) {
    return NextResponse.json({ error: "No se pudo obtener el KuDE" }, { status: pdfRes.status });
  }

  const pdfBuffer = await pdfRes.arrayBuffer();
  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `inline; filename="kude-${params.cdc}.pdf"`,
    },
  });
}
