import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildFEDocument, buildLotePayload, type SifenReceptor } from "@/lib/sifen";

const EKUATIA_HOST = "https://api-ekuatia.neosystem.com.py";
const POLL_ATTEMPTS = 6;
const POLL_DELAY_MS = 1500;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ticketId, tenantId, receptor } = body as {
      ticketId: string;
      tenantId: string;
      receptor?: {
        nombre?: string;
        ruc?: string;          // "12345678-9"
        tipoDocumento?: number;
        numeroDocumento?: string;
        telefono?: string;
        email?: string;
      };
    };

    if (!ticketId || !tenantId) {
      return NextResponse.json({ error: "ticketId y tenantId requeridos" }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    // Cargar API key
    const { data: fc } = await supabase
      .from("fiscal_config")
      .select("ekuatia_api_key")
      .eq("tenant_id", tenantId)
      .single();

    if (!fc?.ekuatia_api_key) {
      return NextResponse.json({ error: "API key de ekuatia no configurada en Configuración → Fiscal" }, { status: 400 });
    }

    // Cargar ticket + items
    const { data: ticket } = await supabase
      .from("tickets")
      .select("*, ticket_items(name, price, quantity)")
      .eq("id", ticketId)
      .eq("tenant_id", tenantId)
      .single();

    if (!ticket) return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
    if (ticket.invoice_status === "approved") {
      return NextResponse.json(
        { error: "Este ticket ya tiene factura aprobada", cdc: ticket.invoice_cdc },
        { status: 409 }
      );
    }

    // Construir receptor
    let sifenReceptor: SifenReceptor;
    if (receptor?.ruc) {
      const parts = receptor.ruc.replace(/\s/g, "").split("-");
      sifenReceptor = {
        naturalezaReceptor:        1,
        tipoContribuyenteReceptor: 2,
        rucReceptor:               parts[0],
        dvReceptor:                parts[1] ?? "0",
        tipoDocumentoReceptor:     null,
        numeroDocumentoReceptor:   null,
        nombreReceptor:            receptor.nombre?.toUpperCase() || "CONTRIBUYENTE",
        telefonoReceptor:          receptor.telefono ?? null,
        emailReceptor:             receptor.email ?? null,
      };
    } else {
      sifenReceptor = {
        naturalezaReceptor:        2,
        tipoContribuyenteReceptor: null,
        rucReceptor:               null,
        dvReceptor:                null,
        tipoDocumentoReceptor:     receptor?.numeroDocumento ? 1 : 5, // 1=CI, 5=Innominado
        numeroDocumentoReceptor:   receptor?.numeroDocumento || "0",
        nombreReceptor:            receptor?.nombre?.toUpperCase() || "SIN NOMBRE",
        telefonoReceptor:          receptor?.telefono ?? null,
        emailReceptor:             receptor?.email ?? null,
      };
    }

    // Construir items
    const ticketItems = (ticket.ticket_items as { name: string; price: number; quantity: number }[]) ?? [];
    const items = ticketItems.length > 0
      ? ticketItems.map((i) => ({ descripcion: i.name, precio: i.price, cantidad: i.quantity ?? 1 }))
      : [{ descripcion: "SERVICIO DE LAVADO", precio: ticket.total, cantidad: 1 }];

    const documento = buildFEDocument({
      receptor: sifenReceptor,
      items,
      totalGs: ticket.total,
      paymentMethod: ticket.payment_method ?? "cash",
    });

    const lotePayload = buildLotePayload(documento);

    // Enviar lote
    const loteRes = await fetch(`${EKUATIA_HOST}/api/sifen/de/lote`, {
      method: "POST",
      headers: {
        "X-API-Key":    fc.ekuatia_api_key,
        "Content-Type": "application/json",
        "Accept":       "application/json",
      },
      body: JSON.stringify(lotePayload),
    });

    const loteData = await loteRes.json();

    if (!loteRes.ok) {
      await supabase.from("tickets").update({
        invoice_status: "error",
        invoice_error:  loteData.resultadoMensaje ?? `HTTP ${loteRes.status}`,
        invoice_receptor_name: receptor?.nombre ?? null,
        invoice_receptor_ruc:  receptor?.ruc ?? null,
      }).eq("id", ticketId);

      return NextResponse.json(
        { error: loteData.resultadoMensaje ?? "Error al enviar lote a ekuatia" },
        { status: 422 }
      );
    }

    const loteId: string = loteData.loteId;

    // Marcar como pendiente mientras se procesa
    await supabase.from("tickets").update({
      invoice_status: "pending",
      invoice_error:  null,
      invoice_receptor_name: receptor?.nombre ?? null,
      invoice_receptor_ruc:  receptor?.ruc ?? null,
    }).eq("id", ticketId);

    // Polling hasta que el lote sea procesado
    let cdc: string | null = null;
    let documentNumber: string | null = null;

    for (let i = 0; i < POLL_ATTEMPTS; i++) {
      await sleep(POLL_DELAY_MS);

      const trackRes = await fetch(
        `${EKUATIA_HOST}/api/sifen/tracking/lote/${encodeURIComponent(loteId)}/documentos`,
        {
          headers: {
            "X-API-Key": fc.ekuatia_api_key,
            "Accept":    "application/json",
          },
        }
      );

      if (!trackRes.ok) continue;

      const docs = await trackRes.json() as Array<{
        cdc?: string;
        documentNumber?: string;
        estadoResultado?: string;
        status?: string;
      }>;

      if (Array.isArray(docs) && docs.length > 0) {
        const doc = docs[0];
        if (doc.status === "ACCEPTED" || doc.estadoResultado === "Aprobado") {
          cdc            = doc.cdc ?? null;
          documentNumber = doc.documentNumber ?? null;
          break;
        }
        if (doc.status === "REJECTED" || doc.estadoResultado === "Rechazado") {
          await supabase.from("tickets").update({
            invoice_status: "rejected",
            invoice_error:  "Rechazado por SIFEN",
          }).eq("id", ticketId);
          return NextResponse.json({ error: "Factura rechazada por SIFEN" }, { status: 422 });
        }
      }
    }

    if (cdc) {
      await supabase.from("tickets").update({
        invoice_cdc:    cdc,
        invoice_number: documentNumber,
        invoice_status: "approved",
        invoice_error:  null,
      }).eq("id", ticketId);

      return NextResponse.json({ cdc, invoiceNumber: documentNumber, loteId });
    }

    // No resolvió en tiempo — queda pending, se puede verificar después
    return NextResponse.json({
      pending: true,
      loteId,
      message: "Lote enviado. La factura se procesará en breve. Verificá en el historial de tickets.",
    });

  } catch (err) {
    console.error("[sifen/emit]", err);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
