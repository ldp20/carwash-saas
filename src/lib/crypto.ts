/**
 * Helpers de encriptación simétrica AES-256-GCM.
 * Usados para guardar la contraseña del usuario temporalmente
 * en payment_intents (antes de que el pago sea confirmado).
 *
 * Requiere env var: PAYMENT_ENCRYPTION_KEY (64 chars hex = 32 bytes)
 * Generá una con: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 */

import crypto from "crypto";

function getKey(): Buffer {
  const key = process.env.PAYMENT_ENCRYPTION_KEY;
  if (!key || key.length !== 64) {
    throw new Error("PAYMENT_ENCRYPTION_KEY debe ser 64 caracteres hex (32 bytes)");
  }
  return Buffer.from(key, "hex");
}

export function encryptPassword(password: string): string {
  const iv        = crypto.randomBytes(16);
  const cipher    = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  const tag       = cipher.getAuthTag();
  return [iv.toString("hex"), encrypted.toString("hex"), tag.toString("hex")].join(":");
}

export function decryptPassword(encryptedStr: string): string {
  const [ivHex, encHex, tagHex] = encryptedStr.split(":");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(encHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}
