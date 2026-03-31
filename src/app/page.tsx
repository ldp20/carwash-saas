export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  Car, CheckCircle2, CreditCard, Calendar, BarChart3, Bell,
  Users, Package, BookOpen, ArrowRight, Star, Shield, Zap,
  UserCheck, LayoutDashboard, Building2, ChevronRight,
  MessageCircle, TrendingUp, Clock,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";

// ─── Data ─────────────────────────────────────────────────────────────────────

async function getPlans() {
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("plans")
      .select("id, name, label, description, price_monthly")
      .order("price_monthly");
    return data ?? [];
  } catch {
    return [];
  }
}

// ─── Static content ────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: CreditCard,
    title: "Caja / POS",
    desc: "Registrá cobros, aplicá descuentos y aceptá todos los medios de pago en segundos.",
    color: "bg-blue-500",
  },
  {
    icon: Calendar,
    title: "Agenda de turnos",
    desc: "Gestioná citas con calendario visual. Evitá solapamientos y no perdas ningún turno.",
    color: "bg-violet-500",
  },
  {
    icon: Bell,
    title: "Notificaciones",
    desc: "Avisá al cliente por WhatsApp, email o SMS cuando su auto está listo.",
    color: "bg-emerald-500",
  },
  {
    icon: BarChart3,
    title: "Reportes",
    desc: "Seguí ingresos diarios, servicios más vendidos y desempeño del equipo.",
    color: "bg-amber-500",
  },
  {
    icon: Package,
    title: "Inventario",
    desc: "Controlá el stock de insumos con alertas de stock mínimo automáticas.",
    color: "bg-rose-500",
  },
  {
    icon: BookOpen,
    title: "Contabilidad",
    desc: "Registrá compras a proveedores, pagos pendientes y balances mensuales.",
    color: "bg-sky-500",
  },
  {
    icon: Users,
    title: "Clientes",
    desc: "Base de datos con historial de visitas, vehículos y puntos de fidelidad.",
    color: "bg-indigo-500",
  },
  {
    icon: UserCheck,
    title: "Comisiones",
    desc: "Calculá automáticamente las comisiones de cada empleado al cerrar el mes.",
    color: "bg-teal-500",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Creá tu cuenta",
    desc: "Registrate en menos de 5 minutos. Elegí tu plan, completá los datos de tu lavadero y pagá con tarjeta de forma segura.",
    icon: Car,
  },
  {
    number: "02",
    title: "Configurá tu lavadero",
    desc: "Agregá tus servicios, precios por tipo de vehículo, empleados y sucursales. Todo desde el panel de administración.",
    icon: LayoutDashboard,
  },
  {
    number: "03",
    title: "Empezá a cobrar",
    desc: "Usá la caja POS para registrar cobros, gestionar turnos y enviar notificaciones automáticas a tus clientes.",
    icon: TrendingUp,
  },
];

const TESTIMONIALS = [
  {
    name: "Carlos Benítez",
    role: "Dueño — Lavadero El Turbo, Asunción",
    text: "Antes usaba cuadernos y planillas de Excel. Con CarWash SaaS organizamos todo en un solo lugar. Los clientes nos escriben agradeciéndonos el aviso por WhatsApp.",
    stars: 5,
  },
  {
    name: "María González",
    role: "Administradora — Auto Spa Premium, San Lorenzo",
    text: "El módulo de comisiones nos ahorró horas de cálculos manuales a fin de mes. Mis empleados confían más en los números ahora.",
    stars: 5,
  },
  {
    name: "Diego Martínez",
    role: "Dueño — Washing Center, Luque",
    text: "Tenemos 2 sucursales y desde un solo panel controlamos todo. El reporte de ingresos diarios lo veo desde el celular antes de llegar al local.",
    stars: 5,
  },
];

const PLAN_HIGHLIGHTS: Record<string, string[]> = {
  basico: [
    "Dashboard en tiempo real",
    "Caja / POS completa",
    "Catálogo de servicios",
    "Base de clientes",
    "1 sucursal",
  ],
  pro: [
    "Todo lo del plan Básico",
    "Agenda de turnos",
    "Gestión de empleados",
    "Comisiones automáticas",
    "Reportes avanzados",
    "Notificaciones al cliente",
    "Módulo de contabilidad",
  ],
  enterprise: [
    "Todo lo del plan Pro",
    "Inventario y stock",
    "Múltiples sucursales",
    "Soporte prioritario",
    "Todos los módulos incluidos",
  ],
};

const STATS = [
  { value: "5 min", label: "Alta desde cero" },
  { value: "11", label: "Módulos incluidos" },
  { value: "3", label: "Canales de notificación" },
  { value: "100%", label: "En la nube" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function LandingPage() {
  const plans = await getPlans();

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-sm">
              <Car className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
            </div>
            <span className="font-bold text-gray-900 text-lg tracking-tight">CarWash SaaS</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-500">
            <a href="#funciones" className="hover:text-gray-900 transition-colors">Funciones</a>
            <a href="#como-funciona" className="hover:text-gray-900 transition-colors">Cómo funciona</a>
            <a href="#precios" className="hover:text-gray-900 transition-colors">Precios</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 font-medium px-3 py-1.5 transition-colors">
              Iniciar sesión
            </Link>
            <Link
              href="/register"
              className="bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              Probar 3 días gratis
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-20 pb-0 px-6">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900" />
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(circle at 25% 50%, #3b82f6 0%, transparent 50%), radial-gradient(circle at 75% 20%, #6366f1 0%, transparent 40%)"
          }}
        />
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px"
          }}
        />

        <div className="relative max-w-6xl mx-auto">
          {/* Badge */}
          <div className="flex justify-center mb-7">
            <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 border border-white/20 text-xs font-medium px-4 py-1.5 rounded-full backdrop-blur-sm">
              <Zap className="w-3.5 h-3.5 text-yellow-400" />
              Diseñado para lavaderos en Paraguay · 3 días gratis sin tarjeta
            </div>
          </div>

          {/* Headline */}
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h1 className="text-5xl sm:text-6xl font-extrabold text-white leading-[1.1] tracking-tight mb-5">
              El sistema que tu{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-400">
                lavadero necesita
              </span>
            </h1>
            <p className="text-lg text-white/60 leading-relaxed">
              Caja, agenda, clientes, inventario, comisiones y notificaciones.
              Todo en un solo panel. Sin instalaciones.
            </p>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4">
            <Link
              href="/register"
              className="w-full sm:w-auto bg-white text-gray-900 text-sm font-bold px-7 py-3.5 rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-center gap-2 shadow-lg"
            >
              Crear mi cuenta gratis
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto text-white/70 text-sm font-medium px-7 py-3.5 rounded-xl border border-white/20 hover:bg-white/10 transition-colors text-center"
            >
              Ya tengo cuenta
            </Link>
          </div>
          <p className="text-center text-white/30 text-xs mb-14">Sin tarjeta requerida · 3 días gratis · Cancelá cuando quieras</p>

          {/* App mockup */}
          <div className="relative max-w-5xl mx-auto">
            {/* Glow behind mockup */}
            <div className="absolute -inset-4 bg-blue-500/20 rounded-3xl blur-2xl" />

            <div className="relative bg-gray-900 rounded-t-2xl border border-white/10 overflow-hidden shadow-2xl">
              {/* Browser chrome */}
              <div className="bg-gray-800/80 border-b border-white/10 px-4 py-3 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                  <div className="w-3 h-3 rounded-full bg-green-500/80" />
                </div>
                <div className="flex-1 mx-4 bg-gray-700/60 rounded-md h-6 flex items-center px-3">
                  <span className="text-gray-400 text-xs">app.carwashsaas.com/t/mi-lavadero/dashboard</span>
                </div>
              </div>

              {/* Dashboard mockup */}
              <div className="flex h-[380px]">
                {/* Sidebar */}
                <div className="w-48 bg-gray-900 border-r border-white/5 p-3 flex flex-col gap-1">
                  <div className="flex items-center gap-2 px-3 py-2 mb-3">
                    <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                      <Car className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="text-white text-xs font-semibold">Mi Lavadero</span>
                  </div>
                  {[
                    { icon: LayoutDashboard, label: "Dashboard", active: true },
                    { icon: CreditCard, label: "Caja / POS", active: false },
                    { icon: Calendar, label: "Agenda", active: false },
                    { icon: Users, label: "Clientes", active: false },
                    { icon: UserCheck, label: "Empleados", active: false },
                    { icon: BarChart3, label: "Reportes", active: false },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs ${
                        item.active
                          ? "bg-primary/20 text-primary"
                          : "text-gray-500"
                      }`}
                    >
                      <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                      {item.label}
                    </div>
                  ))}
                </div>

                {/* Main content */}
                <div className="flex-1 p-5 bg-gray-950/50">
                  <p className="text-white text-sm font-semibold mb-4">Dashboard</p>
                  {/* KPI row */}
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      { label: "Ingresos hoy", value: "Gs. 1.250.000", up: true },
                      { label: "Tickets", value: "23", up: true },
                      { label: "Clientes nuevos", value: "5", up: true },
                      { label: "Pendientes", value: "3", up: false },
                    ].map((kpi) => (
                      <div key={kpi.label} className="bg-gray-800/60 rounded-xl p-3 border border-white/5">
                        <p className="text-gray-500 text-[10px] mb-1">{kpi.label}</p>
                        <p className="text-white text-sm font-bold">{kpi.value}</p>
                        <p className={`text-[10px] mt-1 ${kpi.up ? "text-emerald-400" : "text-yellow-400"}`}>
                          {kpi.up ? "↑ +12% vs ayer" : "↔ sin cambio"}
                        </p>
                      </div>
                    ))}
                  </div>
                  {/* Chart placeholder + table */}
                  <div className="grid grid-cols-5 gap-3">
                    <div className="col-span-3 bg-gray-800/40 rounded-xl p-3 border border-white/5">
                      <p className="text-gray-400 text-[10px] mb-3">Ingresos de la semana</p>
                      <div className="flex items-end gap-1.5 h-24">
                        {[45, 70, 55, 90, 65, 85, 100].map((h, i) => (
                          <div key={i} className="flex-1 rounded-t-sm" style={{
                            height: `${h}%`,
                            background: i === 6 ? "rgb(59 130 246)" : "rgba(59,130,246,0.25)"
                          }} />
                        ))}
                      </div>
                    </div>
                    <div className="col-span-2 bg-gray-800/40 rounded-xl p-3 border border-white/5">
                      <p className="text-gray-400 text-[10px] mb-2">Últimos tickets</p>
                      {["T-001 · Gs. 85.000", "T-002 · Gs. 120.000", "T-003 · Gs. 65.000"].map((t) => (
                        <div key={t} className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
                          <span className="text-gray-400 text-[10px]">{t}</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ──────────────────────────────────────────────────────────── */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {STATS.map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-extrabold text-gray-900 mb-1">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────────────────── */}
      <section id="funciones" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-primary font-semibold text-sm uppercase tracking-widest mb-3">Funciones</p>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
              Todo lo que necesitás para crecer
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-lg">
              Cada módulo está diseñado para el día a día de un lavadero. Activá solo los que necesitás según tu plan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative bg-white rounded-2xl p-6 border border-gray-100 hover:border-primary/20 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
              >
                <div className={`w-11 h-11 rounded-xl ${f.color} flex items-center justify-center mb-4 shadow-sm`}>
                  <f.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1.5">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                <div className="absolute bottom-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight className="w-4 h-4 text-primary" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────────────────── */}
      <section id="como-funciona" className="py-24 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-primary font-semibold text-sm uppercase tracking-widest mb-3">Cómo funciona</p>
            <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">
              Alta en 3 pasos simples
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connector line (desktop) */}
            <div className="hidden md:block absolute top-12 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />

            {STEPS.map((step, i) => (
              <div key={step.number} className="relative flex flex-col items-center text-center">
                {/* Step circle */}
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-2xl bg-white border-2 border-gray-200 flex items-center justify-center shadow-sm">
                    <step.icon className="w-10 h-10 text-primary" />
                  </div>
                  <div className="absolute -top-3 -right-3 w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow">
                    <span className="text-white text-xs font-bold">{i + 1}</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-primary/90 transition-colors shadow-sm"
            >
              Empezar ahora
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-primary font-semibold text-sm uppercase tracking-widest mb-3">Testimonios</p>
            <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">
              Lavaderos que ya crecieron con nosotros
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-gray-50 rounded-2xl p-7 border border-gray-100">
                {/* Stars */}
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 text-sm leading-relaxed mb-5">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary font-bold text-sm">{t.name.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────────────────────── */}
      <section id="precios" className="py-24 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-primary font-semibold text-sm uppercase tracking-widest mb-3">Precios</p>
            <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-3">
              Planes simples y transparentes
            </h2>
            <p className="text-gray-500 text-lg">
              Sin costos ocultos. Cambiá de plan en cualquier momento.
            </p>
          </div>

          {plans.length === 0 ? (
            <p className="text-center text-gray-400">Cargando planes…</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {plans.map((plan, idx) => {
                const highlights = PLAN_HIGHLIGHTS[plan.name] ?? [];
                const isPopular = idx === 1;
                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col rounded-2xl border p-8 ${
                      isPopular
                        ? "bg-gradient-to-b from-primary to-blue-700 border-primary shadow-2xl shadow-primary/30 scale-[1.03]"
                        : "bg-white border-gray-200 shadow-sm"
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-yellow-400 text-gray-900 text-xs font-bold px-4 py-1.5 rounded-full shadow">
                        ⭐ Más popular
                      </div>
                    )}

                    <div className="mb-6">
                      <p className={`text-xs font-bold uppercase tracking-widest mb-2 ${isPopular ? "text-white/60" : "text-gray-400"}`}>
                        {plan.label}
                      </p>
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className={`text-4xl font-extrabold ${isPopular ? "text-white" : "text-gray-900"}`}>
                          Gs. {Math.round(plan.price_monthly).toLocaleString("es-PY")}
                        </span>
                        <span className={`text-sm ${isPopular ? "text-white/50" : "text-gray-400"}`}>/mes</span>
                      </div>
                      {plan.description && (
                        <p className={`text-sm leading-relaxed ${isPopular ? "text-white/70" : "text-gray-500"}`}>
                          {plan.description}
                        </p>
                      )}
                    </div>

                    <ul className="space-y-3 mb-8 flex-1">
                      {highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isPopular ? "text-white/70" : "text-green-500"}`} />
                          <span className={`text-sm ${isPopular ? "text-white/85" : "text-gray-600"}`}>{h}</span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      href={`/register?plan=${plan.name}`}
                      className={`w-full text-center py-3 rounded-xl text-sm font-bold transition-colors ${
                        isPopular
                          ? "bg-white text-primary hover:bg-gray-100"
                          : "bg-primary text-white hover:bg-primary/90"
                      }`}
                    >
                      Elegir {plan.label}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-center text-gray-400 text-sm mt-10">
            Todos los planes incluyen acceso completo a la plataforma · Soporte por WhatsApp · Sin permanencia mínima
          </p>
        </div>
      </section>

      {/* ── Trust strip ────────────────────────────────────────────────────── */}
      <section className="py-10 border-y border-gray-100 bg-white">
        <div className="max-w-4xl mx-auto px-6 flex flex-wrap items-center justify-center gap-10 text-sm text-gray-500">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-green-500" />
            <span>Pago procesado por <strong className="text-gray-700">Bancard</strong></span>
          </div>
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-emerald-500" />
            <span>Soporte en <strong className="text-gray-700">español</strong></span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-blue-500" />
            <span>Alta en <strong className="text-gray-700">menos de 5 minutos</strong></span>
          </div>
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-violet-500" />
            <span>Datos en <strong className="text-gray-700">servidores seguros</strong></span>
          </div>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-28 px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900" />
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(circle at 30% 50%, #3b82f6 0%, transparent 50%), radial-gradient(circle at 80% 30%, #6366f1 0%, transparent 40%)"
          }}
        />
        <div className="relative max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 bg-white/10 border border-white/20 rounded-2xl flex items-center justify-center mx-auto mb-7 backdrop-blur-sm">
            <Car className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-4xl font-extrabold text-white mb-5 tracking-tight">
            Empezá a organizar tu lavadero hoy
          </h2>
          <p className="text-white/60 text-lg mb-10 leading-relaxed">
            Empezá con 3 días de prueba gratuita. Sin tarjeta requerida. Pago seguro con Bancard al activar.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto bg-white text-gray-900 text-base font-bold px-8 py-4 rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-center gap-2 shadow-lg"
            >
              Crear mi cuenta gratis
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto text-white/70 text-base font-medium px-8 py-4 rounded-xl border border-white/20 hover:bg-white/10 transition-colors text-center"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="bg-gray-950 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-start justify-between gap-10 mb-10 pb-10 border-b border-white/10">
            {/* Brand */}
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Car className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-white text-lg">CarWash SaaS</span>
              </div>
              <p className="text-gray-500 text-sm leading-relaxed">
                Sistema de gestión todo-en-uno para lavaderos de autos en Paraguay.
              </p>
            </div>

            {/* Links */}
            <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-sm">
              <div className="flex flex-col gap-3">
                <p className="text-gray-400 font-semibold text-xs uppercase tracking-widest mb-1">Producto</p>
                <a href="#funciones" className="text-gray-500 hover:text-white transition-colors">Funciones</a>
                <a href="#precios" className="text-gray-500 hover:text-white transition-colors">Precios</a>
                <a href="#como-funciona" className="text-gray-500 hover:text-white transition-colors">Cómo funciona</a>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-gray-400 font-semibold text-xs uppercase tracking-widest mb-1">Cuenta</p>
                <Link href="/register" className="text-gray-500 hover:text-white transition-colors">Registrarse</Link>
                <Link href="/login" className="text-gray-500 hover:text-white transition-colors">Iniciar sesión</Link>
                <Link href="/forgot-password" className="text-gray-500 hover:text-white transition-colors">Recuperar contraseña</Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-600">
            <p>© {new Date().getFullYear()} CarWash SaaS. Todos los derechos reservados.</p>
            <p>Hecho con ♥ para lavaderos de Paraguay</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
