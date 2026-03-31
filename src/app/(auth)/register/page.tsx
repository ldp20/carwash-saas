"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Car, Loader2, CheckCircle2, Gift } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Plan = { id: string; name: string; label: string; price_monthly: number };

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    }>
      <PlansLoader />
    </Suspense>
  );
}

function PlansLoader() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const searchParams = useSearchParams();
  const planName = searchParams.get("plan");

  useEffect(() => {
    fetch("/api/public/plans")
      .then((r) => r.json())
      .then((data) => setPlans(data.plans ?? []))
      .catch(() => setPlans([]));
  }, []);

  if (!plans) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return <RegisterForm plans={plans} preselectedPlan={planName} />;
}

function RegisterForm({ plans, preselectedPlan }: { plans: Plan[]; preselectedPlan?: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const defaultPlanId =
    (preselectedPlan ? plans.find((p) => p.name === preselectedPlan)?.id : null) ??
    plans[1]?.id ??
    plans[0]?.id ??
    "";

  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    email: "",
    phone: "",
    password: "",
    password_confirm: "",
    plan_id: defaultPlanId,
  });

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");
  const selectedPlan = plans.find((p) => p.id === form.plan_id);

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (form.password !== form.password_confirm) {
      toast.error("Las contraseñas no coinciden");
      return;
    }
    if (form.password.length < 8) {
      toast.error("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (!form.plan_id) {
      toast.error("Seleccioná un plan");
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create trial account
      const res = await fetch("/api/auth/register-trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: form.business_name,
          owner_name:    form.owner_name,
          email:         form.email,
          phone:         form.phone,
          password:      form.password,
          plan_id:       form.plan_id,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        toast.error(data.error ?? "Error al crear la cuenta");
        setLoading(false);
        return;
      }

      // Step 2: Sign in automatically
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email:    form.email,
        password: form.password,
      });

      if (signInError) {
        toast.error("Cuenta creada. Iniciá sesión manualmente.");
        router.push("/login");
        return;
      }

      // Step 3: Redirect to dashboard
      toast.success("¡Cuenta creada! Tenés 3 días de prueba gratuita.");
      router.push(`/t/${data.slug}/dashboard`);

    } catch {
      toast.error("Error de conexión. Intentá de nuevo.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-7">
          <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-3">
            <Car className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Crear tu cuenta gratis</h1>
          <p className="text-sm text-gray-500 mt-1">
            3 días de prueba sin tarjeta de crédito
          </p>
        </div>

        {/* Trial badge */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-3 mb-5">
          <Gift className="w-5 h-5 text-green-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">3 días de prueba gratuita</p>
            <p className="text-xs text-green-600">Sin tarjeta requerida. Al vencerse, elegís si continuás.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Plan selector */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">
              Elegí tu plan
            </p>
            <div className="grid grid-cols-3 gap-2">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => set("plan_id", p.id)}
                  className={`p-3 rounded-lg border-2 text-left transition-colors ${
                    form.plan_id === p.id
                      ? "border-primary bg-primary/5"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className={`text-sm font-bold ${form.plan_id === p.id ? "text-primary" : "text-gray-800"}`}>
                    {p.label}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{fmt(p.price_monthly)}/mes</p>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Durante el período de prueba tenés acceso completo al plan seleccionado.
            </p>
          </div>

          {/* Datos del negocio */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Datos del negocio
            </p>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Nombre del negocio <span className="text-red-500">*</span>
              </label>
              <input
                value={form.business_name}
                onChange={(e) => set("business_name", e.target.value)}
                required
                placeholder="Ej: Lavadero San Roque"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Tu nombre <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.owner_name}
                  onChange={(e) => set("owner_name", e.target.value)}
                  required
                  placeholder="Juan Pérez"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Teléfono</label>
                <input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+595 9xx xxxxxx"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>

          {/* Credenciales */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Acceso a tu cuenta
            </p>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                required
                placeholder="tu@email.com"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Contraseña <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  required
                  minLength={8}
                  placeholder="Mín. 8 caracteres"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Confirmar</label>
                <input
                  type="password"
                  value={form.password_confirm}
                  onChange={(e) => set("password_confirm", e.target.value)}
                  required
                  placeholder="Repetí la contraseña"
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    form.password_confirm && form.password !== form.password_confirm
                      ? "border-red-300"
                      : "border-gray-200"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">
                {selectedPlan?.label ?? "—"} — Prueba gratuita
              </p>
              <p className="text-xs text-gray-500">Luego {selectedPlan ? fmt(selectedPlan.price_monthly) : "—"}/mes</p>
            </div>
            <span className="text-lg font-bold text-green-600">Gs. 0 hoy</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
            {loading ? "Creando tu cuenta..." : "Comenzar prueba gratuita — 3 días"}
          </button>

          <p className="text-center text-sm text-gray-400">
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Ingresar
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
