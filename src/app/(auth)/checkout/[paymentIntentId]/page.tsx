"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Car, ShieldCheck, CheckCircle2 } from "lucide-react";
import Script from "next/script";

const IS_BYPASS = process.env.NEXT_PUBLIC_BANCARD_BYPASS === "true";

const BANCARD_SCRIPT =
  process.env.NEXT_PUBLIC_BANCARD_STAGING === "true"
    ? "https://vpos.infonet.com.py:8888/checkout/javascript/dist/bancard-checkout-3.0.0.min.js"
    : "https://vpos.infonet.com.py/checkout/javascript/dist/bancard-checkout-3.0.0.min.js";

export default function CheckoutPage() {
  const searchParams      = useSearchParams();
  const params            = useParams();
  const router            = useRouter();
  const processId         = searchParams.get("pid");
  const paymentIntentId   = params.paymentIntentId as string;
  const formRef           = useRef<HTMLDivElement>(null);
  const initialized       = useRef(false);

  useEffect(() => {
    if (!processId || IS_BYPASS || initialized.current) return;

    const tryInit = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Bancard = (window as any).Bancard;
      if (Bancard?.Checkout?.createForm) {
        initialized.current = true;
        Bancard.Checkout.createForm("bancard-checkout-container", processId, {
          styles: {
            "button-background":  "#2563eb",
            "button-border":      "#2563eb",
            "button-text":        "#ffffff",
            "form-background":    "#ffffff",
            "form-border":        "#e5e7eb",
            "header-background":  "#f9fafb",
            "header-text":        "#111827",
            "input-background":   "#ffffff",
            "input-border":       "#d1d5db",
            "input-text":         "#111827",
            "input-placeholder":  "#9ca3af",
            "separator-line":     "#e5e7eb",
          },
        });
      } else {
        setTimeout(tryInit, 200);
      }
    };

    tryInit();
  }, [processId]);

  if (!processId) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Enlace de pago inválido.
      </div>
    );
  }

  return (
    <>
      {!IS_BYPASS && <Script src={BANCARD_SCRIPT} strategy="afterInteractive" />}

      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center py-10 px-4">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center mx-auto mb-3">
            <Car className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">
            {IS_BYPASS ? "Modo de prueba" : "Pago seguro"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {IS_BYPASS
              ? "Bancard está desactivado — simulá el pago para crear tu cuenta"
              : "Completá el pago para activar tu cuenta"}
          </p>
        </div>

        {/* Contenedor del formulario */}
        <div
          ref={formRef}
          className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
        >
          {IS_BYPASS ? (
            /* ── Modo bypass: botón de simulación ── */
            <div className="p-10 text-center">
              <div className="w-14 h-14 bg-yellow-50 border-2 border-yellow-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🧪</span>
              </div>
              <p className="text-sm text-gray-500 mb-6">
                Modo de prueba activo. No se realiza ningún cobro real.
              </p>
              <button
                onClick={() =>
                  router.push(`/checkout/${paymentIntentId}/success`)
                }
                className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary/90 transition-colors"
              >
                <CheckCircle2 className="w-5 h-5" />
                Simular pago aprobado
              </button>
            </div>
          ) : (
            /* ── Bancard iframe ── */
            <div
              id="bancard-checkout-container"
              className="min-h-[420px] flex items-center justify-center"
            >
              <div className="text-center text-gray-400 animate-pulse py-12">
                <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm">Cargando formulario de pago…</p>
              </div>
            </div>
          )}
        </div>

        {!IS_BYPASS && (
          <>
            <div className="mt-5 flex items-center gap-2 text-xs text-gray-400">
              <ShieldCheck className="w-4 h-4 text-green-500" />
              Pago procesado de forma segura por{" "}
              <span className="font-medium text-gray-600">Bancard</span>
            </div>
            <p className="mt-2 text-xs text-gray-400 max-w-sm text-center">
              Tus datos de tarjeta son encriptados y procesados directamente por
              Bancard. En ningún momento accedemos a tu información de pago.
            </p>
          </>
        )}
      </div>
    </>
  );
}
