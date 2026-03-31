import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ─── Template renderer ────────────────────────────────────────────────────────
function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

// ─── Twilio (WhatsApp / SMS) ──────────────────────────────────────────────────
async function sendTwilio(
  accountSid: string,
  authToken: string,
  from: string,
  to: string,
  body: string,
  isWhatsapp: boolean
): Promise<{ success: boolean; error?: string }> {
  const fromFormatted = isWhatsapp
    ? from.startsWith("whatsapp:") ? from : `whatsapp:${from}`
    : from;
  const toFormatted = isWhatsapp
    ? to.startsWith("whatsapp:") ? to : `whatsapp:${to}`
    : to;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const params = new URLSearchParams({ From: fromFormatted, To: toFormatted, Body: body });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const err = await res.json();
    return { success: false, error: err.message ?? `Twilio error ${res.status}` };
  }
  return { success: true };
}

// ─── Resend (Email) ───────────────────────────────────────────────────────────
async function sendResend(
  apiKey: string,
  from: string,
  to: string,
  body: string
): Promise<{ success: boolean; error?: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Tu auto está listo 🚗",
      html: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;">
        <p style="font-size:16px;">${body.replace(/\n/g, "<br>")}</p>
      </div>`,
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    return { success: false, error: err.message ?? `Resend error ${res.status}` };
  }
  return { success: true };
}

// ─── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { ticketId, tenantId, channel, recipient } = await req.json() as {
      ticketId?: string;
      tenantId: string;
      channel: string;
      recipient: string;
    };

    if (!tenantId || !channel || !recipient) {
      return NextResponse.json({ error: "Faltan campos obligatorios: tenantId, channel, recipient" }, { status: 400 });
    }

    const supabase = await createClient();

    // Verify session
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

    // Load channel settings
    const { data: setting } = await supabase
      .from("notification_settings")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("channel", channel)
      .eq("enabled", true)
      .single();

    if (!setting) {
      return NextResponse.json(
        { error: "Canal no configurado o deshabilitado" },
        { status: 400 }
      );
    }

    // Build template variables
    const vars: Record<string, string> = {
      nombre: "Cliente",
      patente: "",
      total: "",
      servicios: "",
    };

    if (ticketId) {
      const { data: ticket } = await supabase
        .from("tickets")
        .select("license_plate, total, ticket_items(name), customers(full_name)")
        .eq("id", ticketId)
        .single();

      if (ticket) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vars.nombre = (ticket.customers as any)?.full_name ?? "Cliente";
        vars.patente = ticket.license_plate ?? "";
        vars.total = ticket.total != null ? "Gs. " + Math.round(ticket.total).toLocaleString("es-PY") : "";
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vars.servicios = ((ticket.ticket_items as any[]) ?? []).map((i: any) => i.name).join(", ");
      }
    }

    const message = renderTemplate(setting.template, vars);
    let result: { success: boolean; error?: string };

    if (channel === "whatsapp") {
      result = await sendTwilio(setting.api_key!, setting.api_secret!, setting.from_value!, recipient, message, true);
    } else if (channel === "sms") {
      result = await sendTwilio(setting.api_key!, setting.api_secret!, setting.from_value!, recipient, message, false);
    } else if (channel === "email") {
      result = await sendResend(setting.api_key!, setting.from_value!, recipient, message);
    } else {
      return NextResponse.json({ error: "Canal inválido" }, { status: 400 });
    }

    // Log the attempt
    await supabase.from("notification_logs").insert({
      tenant_id: tenantId,
      ticket_id: ticketId ?? null,
      channel,
      recipient,
      message,
      status: result.success ? "sent" : "failed",
      error_msg: result.error ?? null,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error inesperado";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
