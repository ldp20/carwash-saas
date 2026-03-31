/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║                    PAGOPAR — Integración de Pagos                       ║
 * ║                    https://pagopar.com / https://api.pagopar.com        ║
 * ╠══════════════════════════════════════════════════════════════════════════╣
 * ║  ESTADO: COMENTADO — listo para activar cuando se decida usar Pagopar.  ║
 * ║                                                                          ║
 * ║  Para activar:                                                           ║
 * ║   1. Crear cuenta en https://pagopar.com                                ║
 * ║   2. Agregar al .env.local:                                             ║
 * ║        PAGOPAR_PUBLIC_KEY=tu-public-key                                 ║
 * ║        PAGOPAR_PRIVATE_KEY=tu-private-key                               ║
 * ║        NEXT_PUBLIC_PAYMENT_PROVIDER=pagopar  (o "bancard")              ║
 * ║   3. Descomentar el código de este archivo                               ║
 * ║   4. Crear /api/payments/pagopar/create/route.ts                        ║
 * ║   5. Crear /api/payments/pagopar/confirm/route.ts                       ║
 * ║   6. Actualizar /checkout/[id]/page.tsx para el widget de Pagopar       ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 *
 * ────────────────────────────────────────────────────────────────────────────
 * DIFERENCIAS CLAVE: Bancard vs Pagopar
 * ────────────────────────────────────────────────────────────────────────────
 *
 * | Característica        | Bancard vPOS               | Pagopar               |
 * |-----------------------|----------------------------|-----------------------|
 * | Token de seguridad    | MD5(key+id+amount+currency)| SHA-512(key+id+amount)|
 * | Checkout              | Iframe JS (bancard-checkout)| Redirect a URL Pagopar|
 * | Confirmación          | Polling manual             | Webhook (IPN)         |
 * | Moneda                | PYG, USD                   | PYG                   |
 * | Tarjetas aceptadas    | Visa, MC, Amex, local      | Visa, MC, local       |
 * | Cuotas                | Sí (configurable)          | Sí                    |
 * | Soporte WhatsApp PY   | Sí                         | Sí                    |
 * | Entorno de pruebas    | Sí (puerto 8888)           | Sí (sandbox)          |
 * | Documentación         | vpos.infonet.com.py        | developers.pagopar.com|
 *
 * VENTAJA Pagopar: usa webhooks IPN → más confiable que polling.
 * VENTAJA Bancard: iframe embebido → el usuario no sale de la app.
 *
 * ────────────────────────────────────────────────────────────────────────────
 */

/* eslint-disable @typescript-eslint/no-unused-vars */

// ─────────────────────────────────────────────────────────────────────────────
// SECCIÓN COMENTADA — descomentar para activar Pagopar
// ─────────────────────────────────────────────────────────────────────────────

/*
import crypto from "crypto";

const PUBLIC_KEY  = process.env.PAGOPAR_PUBLIC_KEY!;
const PRIVATE_KEY = process.env.PAGOPAR_PRIVATE_KEY!;
const IS_SANDBOX  = process.env.PAGOPAR_SANDBOX === "true";

// URLs de la API
const BASE_URL = IS_SANDBOX
  ? "https://sandbox.pagopar.com/api"
  : "https://api.pagopar.com";

// ─── Token SHA-512 ────────────────────────────────────────────────────────────
// Documentación: https://developers.pagopar.com/#autenticacion
// Token = SHA-512(PRIVATE_KEY + PUBLIC_KEY + amount + order_id)
function buildToken(orderId: string, amountGs: number): string {
  const raw = `${PRIVATE_KEY}${PUBLIC_KEY}${amountGs}${orderId}`;
  return crypto.createHash("sha512").update(raw).digest("hex");
}

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type PagoparOrderItem = {
  descripcion:  string;  // "Suscripción Plan Pro"
  cantidad:     number;  // 1
  precio:       number;  // 750000 (guaraníes, entero)
  nro_producto: string;  // SKU / identificador
};

export type PagoparBuyer = {
  nombre:    string;  // "Juan Pérez"
  email:     string;  // "juan@email.com"
  telefono?: string;  // "+595 9xx xxxxxx"
  ruc?:      string;  // RUC (opcional)
  ci?:       string;  // Cédula (opcional)
};

export type PagoparCreateOrderParams = {
  orderId:     string;          // ID único del pedido en tu sistema
  amountGs:    number;          // Total en guaraníes (debe coincidir con suma de items)
  description: string;          // Descripción general
  buyer:       PagoparBuyer;
  items:       PagoparOrderItem[];
  returnUrl:   string;          // URL de retorno tras el pago
  cancelUrl:   string;          // URL de cancelación
  ipnUrl:      string;          // URL webhook para notificación instantánea (IPN)
};

export type PagoparCreateOrderResponse = {
  respuesta:     "0" | "1";     // "0" = error, "1" = éxito
  id_transaccion?: string;      // ID de transacción de Pagopar
  link_pago?:    string;        // URL a la que redirigir al usuario
  razon?:        string;        // Mensaje de error si respuesta = "0"
};

export type PagoparIPNPayload = {
  id_transaccion: string;
  id_pedido:      string;        // tu orderId
  monto:          number;
  estado:         "APROBADO" | "RECHAZADO" | "PENDIENTE" | "CANCELADO";
  hash:           string;        // SHA-512 para verificar autenticidad
  fecha:          string;
};

// ─── Crear orden de pago ───────────────────────────────────────────────────────
// El usuario es redirigido a link_pago para completar el pago en el sitio de Pagopar.
// Tras el pago, Pagopar redirige a returnUrl y también llama a ipnUrl (webhook).

export async function createPagoparOrder(
  params: PagoparCreateOrderParams
): Promise<PagoparCreateOrderResponse> {
  const token = buildToken(params.orderId, params.amountGs);

  const body = {
    token,
    public_key:     PUBLIC_KEY,
    id_pedido:      params.orderId,
    monto:          params.amountGs,
    descripcion:    params.description,
    url_retorno:    params.returnUrl,
    url_cancelacion: params.cancelUrl,
    url_ipn:        params.ipnUrl,
    comprador: {
      nombre:   params.buyer.nombre,
      email:    params.buyer.email,
      telefono: params.buyer.telefono ?? "",
      ruc:      params.buyer.ruc ?? "",
      ci:       params.buyer.ci  ?? "",
    },
    items: params.items.map((item) => ({
      descripcion:  item.descripcion,
      cantidad:     item.cantidad,
      precio:       item.precio,
      nro_producto: item.nro_producto,
    })),
  };

  const res = await fetch(`${BASE_URL}/crear-orden`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });

  return res.json();
}

// ─── Verificar IPN (webhook) ──────────────────────────────────────────────────
// Pagopar llama a tu ipnUrl con los datos del pago.
// Verificá el hash para asegurarte que viene de Pagopar.
//
// Hash de verificación = SHA-512(PRIVATE_KEY + id_transaccion + monto + estado)

export function verifyPagoparIPN(payload: PagoparIPNPayload): boolean {
  const expected = crypto
    .createHash("sha512")
    .update(`${PRIVATE_KEY}${payload.id_transaccion}${payload.monto}${payload.estado}`)
    .digest("hex");
  return expected === payload.hash;
}

// ─── Consultar estado de una orden ───────────────────────────────────────────
// Útil como fallback si el IPN no llegó.

export async function getPagoparOrderStatus(orderId: string): Promise<{
  respuesta: "0" | "1";
  estado?: string;
  razon?: string;
}> {
  const token = crypto
    .createHash("sha512")
    .update(`${PRIVATE_KEY}${PUBLIC_KEY}${orderId}`)
    .digest("hex");

  const res = await fetch(`${BASE_URL}/consultar-orden`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ token, public_key: PUBLIC_KEY, id_pedido: orderId }),
  });

  return res.json();
}
*/

// ─────────────────────────────────────────────────────────────────────────────
// PLAN DE IMPLEMENTACIÓN — Route handlers a crear cuando se active Pagopar
// ─────────────────────────────────────────────────────────────────────────────

/*

// ── 1. POST /api/payments/pagopar/create ────────────────────────────────────
//
// Equivalente al /api/payments/bancard/single-buy de Bancard.
// Diferencia: devuelve { paymentIntentId, redirectUrl } en lugar de { processId }
// El frontend hace window.location.href = redirectUrl (no iframe)
//
// Código base:
//
// export async function POST(req: NextRequest) {
//   const { plan_id, business_name, owner_name, email, phone, password, amount } = await req.json();
//
//   // ... mismas validaciones que single-buy ...
//
//   const result = await createPagoparOrder({
//     orderId:     intent.id,               // UUID del payment_intent
//     amountGs:    Math.round(amount),
//     description: `Suscripción CarWash SaaS — Plan ${plan.label}`,
//     buyer:       { nombre: owner_name, email, telefono: phone },
//     items:       [{ descripcion: `Plan ${plan.label}`, cantidad: 1, precio: Math.round(amount), nro_producto: plan_id }],
//     returnUrl:   `${APP_URL}/checkout/${intent.id}/success`,
//     cancelUrl:   `${APP_URL}/checkout/${intent.id}/cancel`,
//     ipnUrl:      `${APP_URL}/api/payments/pagopar/ipn`,
//   });
//
//   return NextResponse.json({ paymentIntentId: intent.id, redirectUrl: result.link_pago });
// }


// ── 2. POST /api/payments/pagopar/ipn ───────────────────────────────────────
//
// Webhook que Pagopar llama cuando el pago se confirma/rechaza.
// Ventaja sobre Bancard: no necesitás polling, Pagopar te avisa.
//
// export async function POST(req: NextRequest) {
//   const payload = await req.json() as PagoparIPNPayload;
//
//   if (!verifyPagoparIPN(payload)) {
//     return NextResponse.json({ error: "Hash inválido" }, { status: 403 });
//   }
//
//   const intent = await adminSupabase.from("payment_intents").select("*").eq("id", payload.id_pedido).single();
//
//   if (payload.estado === "APROBADO") {
//     // provisionTenant() o actualizar plan según metadata
//   } else {
//     // marcar como rechazado/cancelado
//   }
//
//   return NextResponse.json({ ok: true });
// }


// ── 3. GET /api/payments/pagopar/confirm ────────────────────────────────────
//
// Equivalente al confirm de Bancard pero más simple.
// Solo consulta el estado del payment_intent en tu DB
// (ya fue actualizado por el IPN webhook).
//
// export async function GET(req: NextRequest) {
//   const piid = req.nextUrl.searchParams.get("piid");
//   const intent = await adminSupabase.from("payment_intents").select("*").eq("id", piid).single();
//
//   if (intent.status === "approved") {
//     return NextResponse.json({ status: "approved", slug: intent.slug, email: intent.email });
//   }
//   if (intent.status === "rejected" || intent.status === "cancelled") {
//     return NextResponse.json({ status: intent.status });
//   }
//   return NextResponse.json({ status: "pending" });
// }


// ── 4. Checkout page — ajuste para Pagopar ──────────────────────────────────
//
// En lugar del iframe de Bancard, el checkout redirige directamente.
// Cambiar en /register/page.tsx:
//
//   const res = await fetch("/api/payments/pagopar/create", ...);
//   const { paymentIntentId, redirectUrl } = await res.json();
//   window.location.href = redirectUrl;   // ← redirigir a Pagopar
//
// No se necesita la página /checkout/[id]/page.tsx para Pagopar.
// Pagopar devuelve a /checkout/[id]/success directamente.


// ── 5. Variables de entorno a agregar ────────────────────────────────────────
//
//   PAGOPAR_PUBLIC_KEY=tu-public-key-de-pagopar
//   PAGOPAR_PRIVATE_KEY=tu-private-key-de-pagopar
//   PAGOPAR_SANDBOX=true          # para pruebas
//   NEXT_PUBLIC_PAYMENT_PROVIDER=pagopar   # "bancard" o "pagopar"

*/

// ─── Export vacío para que el archivo sea válido como módulo ─────────────────
export {};
