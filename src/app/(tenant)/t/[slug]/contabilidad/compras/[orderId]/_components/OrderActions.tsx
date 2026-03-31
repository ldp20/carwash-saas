"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Package, CreditCard, XCircle, Loader2 } from "lucide-react";

const PAYMENT_METHODS = [
  { value: "cash", label: "Efectivo" },
  { value: "transfer", label: "Transferencia" },
  { value: "card", label: "Tarjeta" },
  { value: "check", label: "Cheque" },
];

interface Props {
  orderId: string;
  supplierId: string | null;
  slug: string;
  status: string;
  saldo: number;
  totalAmount: number;
  receivePurchaseOrder: (id: string) => Promise<{ success?: boolean; error?: string }>;
  cancelPurchaseOrder: (id: string) => Promise<{ success?: boolean; error?: string }>;
  createSupplierPayment: (data: {
    purchase_order_id: string;
    supplier_id: string | null;
    amount: number;
    payment_method: string;
    notes: string;
  }) => Promise<{ success?: boolean; error?: string }>;
}

export default function OrderActions({
  orderId,
  supplierId,
  slug,
  status,
  saldo,
  totalAmount,
  receivePurchaseOrder,
  cancelPurchaseOrder,
  createSupplierPayment,
}: Props) {
  const router = useRouter();
  const [loadingReceive, setLoadingReceive] = useState(false);
  const [loadingCancel, setLoadingCancel] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payAmount, setPayAmount] = useState(saldo);
  const [payMethod, setPayMethod] = useState("cash");
  const [payNotes, setPayNotes] = useState("");
  const [loadingPay, setLoadingPay] = useState(false);

  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  async function handleReceive() {
    if (!confirm("¿Confirmar recepción? Se actualizará el stock del inventario.")) return;
    setLoadingReceive(true);
    const result = await receivePurchaseOrder(orderId);
    setLoadingReceive(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Orden recibida. Stock actualizado.");
      router.refresh();
    }
  }

  async function handleCancel() {
    if (!confirm("¿Cancelar esta orden? Esta acción no se puede deshacer.")) return;
    setLoadingCancel(true);
    const result = await cancelPurchaseOrder(orderId);
    setLoadingCancel(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Orden cancelada");
      router.push(`/t/${slug}/contabilidad/compras`);
    }
  }

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (payAmount <= 0) {
      toast.error("El monto debe ser mayor a 0");
      return;
    }
    setLoadingPay(true);
    const result = await createSupplierPayment({
      purchase_order_id: orderId,
      supplier_id: supplierId,
      amount: payAmount,
      payment_method: payMethod,
      notes: payNotes,
    });
    setLoadingPay(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Pago registrado");
      setShowPaymentForm(false);
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-2 items-end">
      {/* Primary actions */}
      <div className="flex gap-2">
        {status === "pending" && (
          <button
            onClick={handleReceive}
            disabled={loadingReceive}
            className="flex items-center gap-2 bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {loadingReceive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Package className="w-4 h-4" />}
            Marcar como recibida
          </button>
        )}

        {saldo > 0 && (
          <button
            onClick={() => setShowPaymentForm((v) => !v)}
            className="flex items-center gap-2 bg-primary text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            Registrar pago
          </button>
        )}

        {status === "pending" && (
          <button
            onClick={handleCancel}
            disabled={loadingCancel}
            className="flex items-center gap-2 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            {loadingCancel ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            Cancelar
          </button>
        )}
      </div>

      {/* Payment form */}
      {showPaymentForm && (
        <form
          onSubmit={handlePay}
          className="bg-white border border-gray-200 rounded-xl p-4 w-80 shadow-lg space-y-3 mt-1"
        >
          <h3 className="font-semibold text-gray-900 text-sm">Registrar pago</h3>

          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Monto (saldo: {fmt(saldo)})
            </label>
            <input
              type="number"
              min={0.01}
              max={totalAmount}
              step={0.01}
              value={payAmount}
              onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
              required
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">Método de pago</label>
            <div className="grid grid-cols-2 gap-1">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPayMethod(m.value)}
                  className={`py-1.5 rounded text-xs font-medium border transition-colors ${
                    payMethod === m.value
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">Notas (opcional)</label>
            <input
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Referencia del pago..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPaymentForm(false)}
              className="flex-1 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loadingPay}
              className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {loadingPay && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Confirmar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
