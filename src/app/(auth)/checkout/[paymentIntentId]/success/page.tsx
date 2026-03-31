/**
 * Página de éxito post-pago.
 * Verifica con Bancard la confirmación y provisiona el tenant si fue aprobado.
 * Refresca automáticamente si el pago aún está pendiente de confirmación.
 */

import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle, Car } from "lucide-react";
import SuccessPoller from "./_components/SuccessPoller";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL!;

export default async function SuccessPage({
  params,
}: {
  params: { paymentIntentId: string };
}) {
  // Consultar el resultado del pago en nuestro backend
  const res = await fetch(
    `${APP_URL}/api/payments/bancard/confirm?piid=${params.paymentIntentId}`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    return <ErrorScreen message="Error al verificar el pago. Contactá al soporte." />;
  }

  const data = await res.json();

  // ✅ Aprobado — redirigir a login con mensaje de bienvenida
  if (data.status === "approved" && data.slug) {
    redirect(`/login?registered=1&email=${encodeURIComponent(data.email ?? "")}`);
  }

  // ⏳ Aún pendiente — mostrar spinner con auto-refresh
  if (data.status === "pending" || data.status === "processing") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-8">
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center max-w-sm w-full shadow-sm">
          <div className="w-14 h-14 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-7 h-7 text-yellow-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            Verificando pago…
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            Bancard está procesando tu transacción. Esto tarda unos segundos.
          </p>
          {/* Client component que hace polling automático */}
          <SuccessPoller paymentIntentId={params.paymentIntentId} />
        </div>
      </div>
    );
  }

  // ❌ Rechazado o cancelado
  if (data.status === "rejected" || data.status === "cancelled") {
    return (
      <ErrorScreen
        message={
          data.reason ??
          "El pago fue rechazado. Podés intentar nuevamente con otra tarjeta."
        }
        retry
      />
    );
  }

  // ⌛ Expirado
  if (data.status === "expired") {
    return (
      <ErrorScreen
        message="El tiempo para completar el pago expiró. Por favor intentá nuevamente."
        retry
      />
    );
  }

  return <ErrorScreen message="Estado de pago desconocido. Contactá al soporte." />;
}

function ErrorScreen({ message, retry }: { message: string; retry?: boolean }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-8">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center max-w-sm w-full shadow-sm">
        <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-7 h-7 text-red-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Pago no completado</h1>
        <p className="text-sm text-gray-500 mb-6">{message}</p>
        {retry && (
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Car className="w-4 h-4" /> Intentar nuevamente
          </Link>
        )}
        <p className="text-xs text-gray-400 mt-4">
          ¿Necesitás ayuda?{" "}
          <a href="mailto:soporte@carwashsaas.com" className="text-primary hover:underline">
            Contactar soporte
          </a>
        </p>
      </div>
    </div>
  );
}
