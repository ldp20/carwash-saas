"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function SuccessPoller({ paymentIntentId }: { paymentIntentId: string }) {
  const router = useRouter();

  useEffect(() => {
    // Refrescar la página cada 3 segundos mientras el pago esté pendiente
    const interval = setInterval(() => {
      router.refresh();
    }, 3000);

    return () => clearInterval(interval);
  }, [router]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      <p className="text-xs text-gray-400">Verificando automáticamente…</p>
    </div>
  );
}
