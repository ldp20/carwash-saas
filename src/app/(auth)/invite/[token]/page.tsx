"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Car, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { acceptInvitation } from "@/actions/users";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function InvitePage() {
  const params  = useParams();
  const router  = useRouter();
  const token   = params.token as string;

  const [status, setStatus]   = useState<"loading" | "ready" | "accepting" | "done" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsLoggedIn(!!user);
      setStatus("ready");
    });
  }, []);

  async function handleAccept() {
    setStatus("accepting");
    const result = await acceptInvitation(token);
    if (result.error) {
      setErrorMsg(result.error);
      setStatus("error");
    } else {
      setStatus("done");
      setTimeout(() => router.push(`/t/${result.slug}/dashboard`), 2000);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Car className="w-7 h-7 text-white" />
          </div>

          {status === "loading" && (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Verificando invitación…</p>
            </>
          )}

          {status === "ready" && !isLoggedIn && (
            <>
              <h1 className="text-xl font-bold text-gray-900 mb-2">Invitación a CarWash SaaS</h1>
              <p className="text-gray-500 text-sm mb-6">
                Para aceptar la invitación, primero iniciá sesión o creá una cuenta con el email al que fue enviada la invitación.
              </p>
              <div className="flex flex-col gap-3">
                <Link
                  href={`/login?redirect=/invite/${token}`}
                  className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  Iniciar sesión
                </Link>
                <Link
                  href={`/register?redirect=/invite/${token}`}
                  className="w-full border border-gray-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Crear cuenta nueva
                </Link>
              </div>
            </>
          )}

          {status === "ready" && isLoggedIn && (
            <>
              <h1 className="text-xl font-bold text-gray-900 mb-2">Unirte al negocio</h1>
              <p className="text-gray-500 text-sm mb-6">
                Hacé clic para aceptar la invitación y acceder al panel del negocio.
              </p>
              <button
                onClick={handleAccept}
                className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                Aceptar invitación
              </button>
            </>
          )}

          {status === "accepting" && (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Procesando…</p>
            </>
          )}

          {status === "done" && (
            <>
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7 text-green-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-2">¡Bienvenido al equipo!</h2>
              <p className="text-sm text-gray-500">Redirigiendo al panel…</p>
            </>
          )}

          {status === "error" && (
            <>
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-7 h-7 text-red-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-2">No se pudo aceptar</h2>
              <p className="text-sm text-red-600 mb-5">{errorMsg}</p>
              <Link href="/login" className="text-sm text-primary hover:underline">
                Ir al inicio de sesión
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
