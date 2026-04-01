"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, X, Loader2, Send, Power, Trash2, Megaphone } from "lucide-react";
import { createPromotion, togglePromotion, deletePromotion, sendPromotion, type Promotion } from "@/actions/promociones";

type Customer = { id: string; full_name: string; phone: string | null; email: string | null };

interface Props {
  tenantId: string;
  slug: string;
  promotions: Promotion[];
  customers: Customer[];
  hasNotifications: boolean;
}

const CHANNELS = [
  { value: "whatsapp", label: "💬 WhatsApp", field: "phone" as const },
  { value: "email",    label: "✉️ Email",    field: "email" as const },
  { value: "sms",      label: "📱 SMS",      field: "phone" as const },
];

const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

export default function PromocionesClient({ tenantId, slug, promotions: initial, customers, hasNotifications }: Props) {
  const [promotions, setPromotions] = useState(initial);
  const [showNew, setShowNew]       = useState(false);
  const [sendModal, setSendModal]   = useState<Promotion | null>(null);
  const [saving, setSaving]         = useState(false);
  const [sending, setSending]       = useState(false);

  // Form nueva promo
  const [form, setForm] = useState({
    name: "", description: "", discount_type: "percentage" as "percentage" | "fixed",
    discount_value: "", min_amount: "", valid_from: "", valid_to: "",
  });

  // Send form
  const [sendChannel, setSendChannel] = useState<"whatsapp" | "email" | "sms">("whatsapp");
  const [sendMessage, setSendMessage] = useState("");
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);
  const [manualRecipient, setManualRecipient] = useState("");

  function resetForm() {
    setForm({ name: "", description: "", discount_type: "percentage", discount_value: "", min_amount: "", valid_from: "", valid_to: "" });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.discount_value) return;
    setSaving(true);
    const result = await createPromotion(tenantId, slug, {
      name:           form.name.trim(),
      description:    form.description || undefined,
      discount_type:  form.discount_type,
      discount_value: parseFloat(form.discount_value),
      min_amount:     form.min_amount ? parseFloat(form.min_amount) : undefined,
      valid_from:     form.valid_from || undefined,
      valid_to:       form.valid_to || undefined,
    });
    setSaving(false);
    if (result.error) { toast.error(result.error); return; }
    toast.success("Promoción creada");
    setShowNew(false);
    resetForm();
    // Optimistic add — page will revalidate
    window.location.reload();
  }

  async function handleToggle(promo: Promotion) {
    const result = await togglePromotion(promo.id, promo.is_active, slug);
    if (result.error) { toast.error(result.error); return; }
    setPromotions((prev) => prev.map((p) => p.id === promo.id ? { ...p, is_active: !p.is_active } : p));
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta promoción?")) return;
    const result = await deletePromotion(id, slug);
    if (result.error) { toast.error(result.error); return; }
    setPromotions((prev) => prev.filter((p) => p.id !== id));
    toast.success("Eliminada");
  }

  function openSendModal(promo: Promotion) {
    setSendModal(promo);
    const discount = promo.discount_type === "percentage"
      ? `${promo.discount_value}% de descuento`
      : `${fmt(promo.discount_value)} de descuento`;
    setSendMessage(`¡Hola! Te informamos que tenemos una promoción especial: *${promo.name}* — ${discount}. ${promo.valid_to ? `Válido hasta ${new Date(promo.valid_to).toLocaleDateString("es-PY")}. ` : ""}¡No te lo pierdas! 🚗✨`);
    setSelectedCustomers([]);
    setManualRecipient("");
    setSendChannel("whatsapp");
  }

  function toggleCustomer(id: string) {
    setSelectedCustomers((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);
  }

  function selectAll() {
    const field = CHANNELS.find((c) => c.value === sendChannel)?.field ?? "phone";
    const eligible = customers.filter((c) => c[field]);
    setSelectedCustomers(eligible.map((c) => c.id));
  }

  async function handleSend() {
    if (!sendModal) return;
    const field = CHANNELS.find((c) => c.value === sendChannel)?.field ?? "phone";

    const recipients: { customerId?: string; recipient: string }[] = [];

    // From selected customers
    for (const cid of selectedCustomers) {
      const c = customers.find((x) => x.id === cid);
      if (c && c[field]) recipients.push({ customerId: cid, recipient: c[field]! });
    }

    // Manual recipient
    if (manualRecipient.trim()) {
      recipients.push({ recipient: manualRecipient.trim() });
    }

    if (recipients.length === 0) {
      toast.error("Seleccioná al menos un destinatario");
      return;
    }

    setSending(true);
    const result = await sendPromotion({
      tenantId, promotionId: sendModal.id,
      channel: sendChannel, recipients, message: sendMessage,
    });
    setSending(false);
    if (result.success) {
      toast.success(`Enviado a ${result.sent} destinatario${result.sent !== 1 ? "s" : ""}${result.failed > 0 ? ` (${result.failed} fallidos)` : ""}`);
      setSendModal(null);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Promociones</h1>
            <p className="text-sm text-gray-500">Creá y enviá promociones a tus clientes</p>
          </div>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" /> Nueva promoción
        </button>
      </div>

      {!hasNotifications && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-sm text-yellow-800">
          ⚠️ El módulo de <strong>Notificaciones</strong> no está activo en tu plan. Podés crear promociones pero el envío por WhatsApp/Email/SMS requiere activar ese módulo.
        </div>
      )}

      {/* Lista de promociones */}
      <div className="space-y-3">
        {promotions.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
            No hay promociones aún. Creá la primera.
          </div>
        )}
        {promotions.map((promo) => (
          <div key={promo.id} className={`bg-white rounded-xl border shadow-sm p-5 ${promo.is_active ? "border-gray-100" : "border-gray-100 opacity-60"}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${promo.is_active ? "bg-green-500" : "bg-gray-300"}`} />
                  <h3 className="font-semibold text-gray-900">{promo.name}</h3>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                    {promo.discount_type === "percentage"
                      ? `${promo.discount_value}% OFF`
                      : `${fmt(promo.discount_value)} OFF`}
                  </span>
                </div>
                {promo.description && <p className="text-sm text-gray-500 mb-2">{promo.description}</p>}
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  {promo.min_amount && <span>Mín. {fmt(promo.min_amount)}</span>}
                  {promo.valid_from && <span>Desde {new Date(promo.valid_from).toLocaleDateString("es-PY")}</span>}
                  {promo.valid_to   && <span>Hasta {new Date(promo.valid_to).toLocaleDateString("es-PY")}</span>}
                  {!promo.valid_from && !promo.valid_to && <span>Sin fecha límite</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => openSendModal(promo)}
                  disabled={!hasNotifications}
                  className="flex items-center gap-1.5 text-sm bg-primary/10 text-primary hover:bg-primary/20 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" /> Enviar
                </button>
                <button onClick={() => handleToggle(promo)} title={promo.is_active ? "Desactivar" : "Activar"} className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100">
                  <Power className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(promo.id)} className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-gray-100">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal nueva promoción */}
      {showNew && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Nueva promoción</h2>
              <button onClick={() => { setShowNew(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required placeholder="Ej: Descuento de verano" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={2} placeholder="Detalles de la promoción..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de descuento</label>
                  <select value={form.discount_type} onChange={(e) => setForm((p) => ({ ...p, discount_type: e.target.value as "percentage" | "fixed" }))} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30">
                    <option value="percentage">Porcentaje (%)</option>
                    <option value="fixed">Monto fijo (Gs.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valor {form.discount_type === "percentage" ? "(%)" : "(Gs.)"} *
                  </label>
                  <input type="number" value={form.discount_value} onChange={(e) => setForm((p) => ({ ...p, discount_value: e.target.value }))} required min="0" placeholder="0" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monto mínimo de compra (Gs.)</label>
                <input type="number" value={form.min_amount} onChange={(e) => setForm((p) => ({ ...p, min_amount: e.target.value }))} min="0" placeholder="0 = sin mínimo" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Válida desde</label>
                  <input type="date" value={form.valid_from} onChange={(e) => setForm((p) => ({ ...p, valid_from: e.target.value }))} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Válida hasta</label>
                  <input type="date" value={form.valid_to} onChange={(e) => setForm((p) => ({ ...p, valid_to: e.target.value }))} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowNew(false); resetForm(); }} className="flex-1 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? "Creando..." : "Crear promoción"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal enviar promoción */}
      {sendModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h2 className="font-semibold text-gray-900">Enviar: {sendModal.name}</h2>
                <p className="text-xs text-gray-400 mt-0.5">Seleccioná canal y destinatarios</p>
              </div>
              <button onClick={() => setSendModal(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Canal */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Canal de envío</p>
                <div className="flex gap-2">
                  {CHANNELS.map((ch) => (
                    <button key={ch.value} type="button" onClick={() => setSendChannel(ch.value as "whatsapp" | "email" | "sms")}
                      className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${sendChannel === ch.value ? "bg-primary text-white border-primary" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}>
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mensaje */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Mensaje</p>
                <textarea value={sendMessage} onChange={(e) => setSendMessage(e.target.value)} rows={4}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
              </div>

              {/* Destinatario manual */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Destinatario manual (opcional)</p>
                <input value={manualRecipient} onChange={(e) => setManualRecipient(e.target.value)}
                  placeholder={sendChannel === "email" ? "email@ejemplo.com" : "+595 9xx xxxxxx"}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>

              {/* Clientes */}
              {customers.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Clientes de la base de datos</p>
                    <button onClick={selectAll} className="text-xs text-primary hover:underline">Seleccionar todos</button>
                  </div>
                  <div className="border border-gray-100 rounded-lg max-h-48 overflow-y-auto divide-y divide-gray-50">
                    {customers
                      .filter((c) => {
                        const field = CHANNELS.find((ch) => ch.value === sendChannel)?.field ?? "phone";
                        return c[field];
                      })
                      .map((c) => {
                        const field = CHANNELS.find((ch) => ch.value === sendChannel)?.field ?? "phone";
                        return (
                          <label key={c.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 cursor-pointer">
                            <input type="checkbox" checked={selectedCustomers.includes(c.id)} onChange={() => toggleCustomer(c.id)} className="rounded border-gray-300 text-primary" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-800 truncate">{c.full_name}</p>
                              <p className="text-xs text-gray-400">{c[field]}</p>
                            </div>
                          </label>
                        );
                      })}
                  </div>
                  {selectedCustomers.length > 0 && (
                    <p className="text-xs text-primary mt-1">{selectedCustomers.length} cliente{selectedCustomers.length !== 1 ? "s" : ""} seleccionado{selectedCustomers.length !== 1 ? "s" : ""}</p>
                  )}
                </div>
              )}

              <button
                onClick={handleSend}
                disabled={sending || (!selectedCustomers.length && !manualRecipient.trim())}
                className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-lg font-medium text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {sending ? "Enviando..." : `Enviar a ${selectedCustomers.length + (manualRecipient.trim() ? 1 : 0)} destinatario${selectedCustomers.length + (manualRecipient.trim() ? 1 : 0) !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
