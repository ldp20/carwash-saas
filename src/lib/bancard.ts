/**
 * Bancard vPOS 2.0 — Cliente API
 *
 * Docs de referencia: https://vpos.infonet.com.py
 * Token: MD5(private_key + shop_process_id + amount + currency)
 */

import crypto from "crypto";

const PRIVATE_KEY = process.env.BANCARD_PRIVATE_KEY!;
const PUBLIC_KEY  = process.env.BANCARD_PUBLIC_KEY!;
const IS_STAGING  = process.env.BANCARD_STAGING === "true";

export const BANCARD_BASE_URL = IS_STAGING
  ? "https://vpos.infonet.com.py:8888"
  : "https://vpos.infonet.com.py";

export const BANCARD_SCRIPT_URL = `${BANCARD_BASE_URL}/checkout/javascript/dist/bancard-checkout-3.0.0.min.js`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function md5(str: string): string {
  return crypto.createHash("md5").update(str).digest("hex");
}

/** Guaraníes → "150000.00" (siempre 2 decimales con punto) */
export function formatAmountBancard(guaranies: number): string {
  return guaranies.toFixed(2);
}

// ─── Tokens por operación ────────────────────────────────────────────────────

/** single_buy: MD5(private_key + shop_process_id + amount + currency) */
function tokenSingleBuy(shopProcessId: number, amount: string): string {
  return md5(PRIVATE_KEY + shopProcessId + amount + "PYG");
}

/** get_confirmation: MD5(private_key + shop_process_id + "get_confirmation") */
function tokenConfirmation(shopProcessId: number): string {
  return md5(PRIVATE_KEY + shopProcessId + "get_confirmation");
}

/** rollback: MD5(private_key + shop_process_id + "rollback" + "0.00") */
function tokenRollback(shopProcessId: number): string {
  return md5(PRIVATE_KEY + shopProcessId + "rollback" + "0.00");
}

// ─── Tipos de respuesta ───────────────────────────────────────────────────────

export type BancardSingleBuyResponse = {
  status: "success" | "error";
  process_id?: string;
  messages?: { key: string; dsc: string }[];
};

export type BancardConfirmation = {
  token: string;
  shop_process_id: number;
  response: "S" | "N";           // S = aprobado, N = rechazado
  response_code: string;
  response_description: string;
  extended_response_description: string;
  ticket_number: string;
  authorization_number: string;
  amount: string;
  currency: string;
  payment_method_name: string;
};

export type BancardConfirmationResponse = {
  status: "success" | "error";
  confirmation?: BancardConfirmation;
  messages?: { key: string; dsc: string }[];
};

// ─── Operaciones ──────────────────────────────────────────────────────────────

/**
 * Crea una solicitud de pago (single buy) en Bancard.
 * Devuelve un process_id que se usa para renderizar el formulario de pago.
 */
export async function createSingleBuy(params: {
  shopProcessId: number;
  amountGs: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<BancardSingleBuyResponse> {
  const amount = formatAmountBancard(params.amountGs);
  const token  = tokenSingleBuy(params.shopProcessId, amount);

  const body = {
    public_key: PUBLIC_KEY,
    operation: {
      token,
      shop_process_id: params.shopProcessId,
      currency:        "PYG",
      amount,
      additional_data: "",
      description:     params.description,
      return_url:      params.returnUrl,
      cancel_url:      params.cancelUrl,
    },
  };

  const res = await fetch(`${BANCARD_BASE_URL}/vpos/api/0.3/single_buy`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });

  return res.json();
}

/**
 * Consulta el resultado de un pago.
 * Llamar después de que el usuario vuelve de Bancard.
 */
export async function getSingleBuyConfirmation(
  shopProcessId: number
): Promise<BancardConfirmationResponse> {
  const token = tokenConfirmation(shopProcessId);

  const body = {
    public_key: PUBLIC_KEY,
    operation: {
      token,
      shop_process_id: shopProcessId,
    },
  };

  const res = await fetch(
    `${BANCARD_BASE_URL}/vpos/api/0.3/single_buy/confirmations`,
    {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    }
  );

  return res.json();
}

/**
 * Revierte (rollback) un pago procesado.
 */
export async function rollbackSingleBuy(shopProcessId: number) {
  const token = tokenRollback(shopProcessId);

  const body = {
    public_key: PUBLIC_KEY,
    operation: {
      token,
      shop_process_id: shopProcessId,
    },
  };

  const res = await fetch(`${BANCARD_BASE_URL}/vpos/api/0.3/single_buy/rollback`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });

  return res.json();
}
