import Link from "next/link";
import { XCircle } from "lucide-react";

export default function CancelPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center max-w-sm w-full shadow-sm">
        <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-7 h-7 text-gray-400" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Pago cancelado</h1>
        <p className="text-sm text-gray-500 mb-6">
          Cancelaste el proceso de pago. Tu cuenta no fue creada.
          Podés intentarlo nuevamente cuando quieras.
        </p>
        <Link
          href="/register"
          className="inline-flex items-center justify-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors w-full"
        >
          Volver al registro
        </Link>
        <Link
          href="/login"
          className="block text-sm text-gray-400 hover:text-gray-600 mt-3"
        >
          Ya tengo cuenta — Ingresar
        </Link>
      </div>
    </div>
  );
}
