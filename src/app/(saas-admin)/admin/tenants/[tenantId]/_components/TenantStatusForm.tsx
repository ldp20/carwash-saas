"use client";

import { updateTenantStatus } from "@/actions/tenants";
import { toast } from "sonner";
import { useState } from "react";

const STATUS_OPTIONS = [
  { value: "active", label: "Activo" },
  { value: "trial", label: "En prueba" },
  { value: "suspended", label: "Suspendido" },
  { value: "cancelled", label: "Cancelado" },
];

export default function TenantStatusForm({
  tenantId,
  currentStatus,
}: {
  tenantId: string;
  currentStatus: string;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  async function handleChange(newStatus: string) {
    setLoading(true);
    const result = await updateTenantStatus(tenantId, newStatus);
    if (result.error) {
      toast.error(result.error);
    } else {
      setStatus(newStatus);
      toast.success("Estado actualizado");
    }
    setLoading(false);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h2 className="font-semibold text-gray-900 mb-4">Estado de la cuenta</h2>
      <div className="space-y-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => handleChange(opt.value)}
            disabled={loading || status === opt.value}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
              status === opt.value
                ? "bg-primary text-white font-medium"
                : "text-gray-700 hover:bg-gray-50 border border-gray-200"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
