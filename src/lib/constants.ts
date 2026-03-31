export const MODULE_KEYS = [
  "dashboard",
  "servicios",
  "caja",
  "agenda",
  "clientes",
  "empleados",
  "inventario",
  "sucursales",
  "reportes",
  "notificaciones",
  "contabilidad",
] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];

export const PLAN_MODULES: Record<string, ModuleKey[]> = {
  basico: ["dashboard", "servicios", "caja", "clientes"],
  pro: ["dashboard", "servicios", "caja", "clientes", "agenda", "empleados", "reportes", "notificaciones", "contabilidad"],
  enterprise: [
    "dashboard",
    "servicios",
    "caja",
    "clientes",
    "agenda",
    "empleados",
    "reportes",
    "inventario",
    "sucursales",
    "notificaciones",
    "contabilidad",
  ],
};

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: "Dashboard",
  servicios: "Servicios",
  caja: "Caja / POS",
  agenda: "Agenda",
  clientes: "Clientes",
  empleados: "Empleados",
  inventario: "Inventario",
  sucursales: "Sucursales",
  reportes: "Reportes",
  notificaciones: "Notificaciones",
  contabilidad: "Contabilidad",
};

export const TENANT_ROLES = ["owner", "admin", "employee", "cashier"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];

export const TENANT_STATUS = ["active", "suspended", "trial", "cancelled"] as const;
export type TenantStatus = (typeof TENANT_STATUS)[number];
