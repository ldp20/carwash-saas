import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formatea un monto en Guaraníes. Ej: formatCurrency(150000) → "Gs. 150.000" */
export function formatCurrency(amount: number): string {
  return "Gs. " + Math.round(amount).toLocaleString("es-PY");
}

/** Formatea una fecha en formato local paraguayo. Ej: "12/03/2025" */
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

/** Formatea una fecha con nombre de mes. Ej: "12 de marzo de 2025" */
export function formatDateLong(date: string | Date): string {
  return new Intl.DateTimeFormat("es-PY", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}
