"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTenant } from "@/context/TenantContext";
import { cn } from "@/lib/utils";
import { logout } from "@/actions/auth";
import {
  Car, LayoutDashboard, Sparkles, CreditCard, Users,
  Calendar, UserCheck, BarChart3, Package, Building2, LogOut, Bell, BookOpen, UsersRound, UserCircle, Settings, Megaphone,
} from "lucide-react";

const NAV_ITEMS = [
  { key: "dashboard",       label: "Dashboard",       icon: LayoutDashboard },
  { key: "caja",            label: "Caja / POS",      icon: CreditCard },
  { key: "servicios",       label: "Servicios",       icon: Sparkles },
  { key: "agenda",          label: "Agenda",          icon: Calendar },
  { key: "clientes",        label: "Clientes",        icon: Users },
  { key: "empleados",       label: "Empleados",       icon: UserCheck },
  { key: "inventario",      label: "Inventario",      icon: Package },
  { key: "sucursales",      label: "Sucursales",      icon: Building2 },
  { key: "reportes",        label: "Reportes",        icon: BarChart3 },
  { key: "notificaciones",  label: "Notificaciones",  icon: Bell },
  { key: "contabilidad",    label: "Contabilidad",    icon: BookOpen },
  { key: "promociones",    label: "Promociones",     icon: Megaphone },
  { key: "equipo",         label: "Equipo",          icon: UsersRound },
  { key: "configuracion",  label: "Configuración",   icon: Settings },
];

export default function TenantSidebar() {
  const pathname = usePathname();
  const { tenant, hasModule } = useTenant();
  const base = `/t/${tenant.slug}`;

  // "equipo" y "configuracion" son visibles siempre (no requieren módulo extra)
  const ALWAYS_VISIBLE = ["equipo", "configuracion", "promociones"];
  const visibleItems = NAV_ITEMS.filter(
    (item) => ALWAYS_VISIBLE.includes(item.key) || hasModule(item.key)
  );

  return (
    <aside className="w-60 bg-sidebar flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
          <Car className="w-4 h-4 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-sidebar-foreground truncate">{tenant.name}</p>
          <p className="text-xs text-sidebar-foreground/60 capitalize">{tenant.planName}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {visibleItems.map((item) => {
          const href = `${base}/${item.key}`;
          const active = pathname.startsWith(href);
          return (
            <Link
              key={item.key}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User info + perfil + logout */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Link
          href={`${base}/perfil`}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
            pathname.startsWith(`${base}/perfil`)
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
          )}
        >
          <UserCircle className="w-4 h-4 flex-shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium leading-tight">Mi perfil</p>
            <p className="truncate text-[10px] opacity-60 capitalize leading-tight">{tenant.userRole}</p>
          </div>
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground w-full transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  );
}
