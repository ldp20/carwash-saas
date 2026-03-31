"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Car, Users, LayoutGrid, Settings, LogOut, CreditCard, UserCircle } from "lucide-react";
import { logout } from "@/actions/auth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin",         label: "Dashboard", icon: LayoutGrid, exact: true  },
  { href: "/admin/tenants", label: "Clientes",  icon: Users,      exact: false },
  { href: "/admin/pagos",   label: "Pagos",     icon: CreditCard, exact: false },
  { href: "/admin/plans",   label: "Planes",    icon: Settings,   exact: false },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 bg-sidebar flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
          <Car className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-sidebar-foreground">CarWash SaaS</p>
          <p className="text-xs text-sidebar-foreground/60">Panel Admin</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Perfil + Logout */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Link
          href="/admin/perfil"
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
            pathname.startsWith("/admin/perfil")
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
          )}
        >
          <UserCircle className="w-4 h-4 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight">Mi perfil</p>
            <p className="text-[10px] opacity-60 leading-tight">Super Admin</p>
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
