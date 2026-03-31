"use client";

import { useState } from "react";
import { toast } from "sonner";
import { X, Loader2, Percent, DollarSign, Trash2 } from "lucide-react";
import { upsertEmployeeCommission, deleteEmployeeCommission } from "@/actions/comisiones";
import type { CommissionType, EmployeeCommissionRule } from "@/actions/comisiones";

interface Props {
  tenantId: string;
  employee: { id: string; full_name: string };
  existing: EmployeeCommissionRule | null;
  onClose: () => void;
}

export default function ComisionModal({ tenantId, employee, existing, onClose }: Props) {
  const [type, setType] = useState<CommissionType>(existing?.type ?? "percentage");
  const [value, setValue] = useState<string>(existing?.value?.toString() ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave() {
    const numVal = parseFloat(value);
    if (isNaN(numVal) || numVal < 0) {
      toast.error("Ingresá un valor válido");
      return;
    }
    if (type === "percentage" && numVal > 100) {
      toast.error("El porcentaje no puede superar 100%");
      return;
    }
    setSaving(true);
    const result = await upsertEmployeeCommission({
      tenant_id: tenantId,
      employee_id: employee.id,
      type,
      value: numVal,
      notes: notes || null,
    });
    setSaving(false);
    if (result.error) {
      toast.error(`Error: ${result.error}`);
    } else {
      toast.success("Comisión guardada");
      onClose();
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteEmployeeCommission(employee.id);
    setDeleting(false);
    if (result.error) {
      toast.error(`Error: ${result.error}`);
    } else {
      toast.success("Comisión eliminada");
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <p className="font-semibold text-gray-900">Comisión — {employee.full_name}</p>
            <p className="text-xs text-gray-400">Configurar comisión por servicio atendido</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Type selector */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Tipo de comisión</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setType("percentage")}
                className={`flex items-center justify-center gap-2 py-3 rounded-lg border text-sm font-medium transition-colors ${
                  type === "percentage"
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-gray-600 border-gray-200 hover:border-primary"
                }`}
              >
                <Percent className="w-4 h-4" />
                Porcentaje
              </button>
              <button
                onClick={() => setType("fixed")}
                className={`flex items-center justify-center gap-2 py-3 rounded-lg border text-sm font-medium transition-colors ${
                  type === "fixed"
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-gray-600 border-gray-200 hover:border-primary"
                }`}
              >
                <DollarSign className="w-4 h-4" />
                Monto fijo
              </button>
            </div>
          </div>

          {/* Value */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {type === "percentage" ? "Porcentaje (%)" : "Monto por ticket (Gs.)"}
            </label>
            <div className="relative">
              <input
                type="number"
                min={0}
                step={type === "percentage" ? "0.5" : "1000"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={type === "percentage" ? "ej: 10" : "ej: 5000"}
                className="w-full pl-4 pr-12 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                {type === "percentage" ? "%" : "Gs."}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {type === "percentage"
                ? "Porcentaje sobre el total del ticket atendido"
                : "Monto fijo por cada ticket atendido"}
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas (opcional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ej: Aplica solo fines de semana"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          {existing ? (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-1.5 text-red-500 hover:text-red-600 text-sm disabled:opacity-50"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Quitar comisión
            </button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
