"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTenant } from "@/context/TenantContext";
import { toast } from "sonner";
import { Plus, Trash2, Receipt, ChevronRight, BellRing, Loader2, CheckCircle2, Printer, X, UserSearch, FileText, Search } from "lucide-react";

type VehicleType = { id: string; name: string; icon: string | null };
type Service = { id: string; name: string };
type ServicePrice = { service_id: string; vehicle_type_id: string; price: number; services: Service };
type Combo = { id: string; name: string; price: number };
type Employee = { id: string; full_name: string };
type Customer = { id: string; full_name: string; phone: string | null; email: string | null };

type CartItem = {
  id: string;
  name: string;
  price: number;
  type: "service" | "combo";
  referenceId: string;
};

type EnabledChannel = { channel: "whatsapp" | "email" | "sms"; auto_send: boolean };

type CompletedTicket = {
  id: string;
  number: string;
  total: number;
  subtotal: number;
  discount: number;
  paymentMethod: string;
  vehicleName: string;
  licensePlate: string;
  items: { name: string; price: number }[];
  createdAt: Date;
};

const PAYMENT_METHODS = [
  { value: "cash", label: "Efectivo" },
  { value: "card", label: "Tarjeta" },
  { value: "transfer", label: "Transferencia" },
];

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "💬 WhatsApp",
  email: "✉️ Email",
  sms: "📱 SMS",
};

export default function POSClient({ slug }: { slug: string }) {
  const { tenant, hasModule } = useTenant();
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [servicePrices, setServicePrices] = useState<ServicePrice[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Notification state
  const notificationsEnabled = hasModule("notificaciones");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [completedTicket, setCompletedTicket] = useState<CompletedTicket | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceReceptor, setInvoiceReceptor] = useState({ nombre: "", ruc: "", tipoDocumento: 5, numeroDocumento: "", email: "" });
  const [emittingInvoice, setEmittingInvoice] = useState(false);
  const [lookingUpRuc, setLookingUpRuc] = useState(false);
  const [rucError, setRucError] = useState<string | null>(null);
  const [invoiceCdc, setInvoiceCdc] = useState<string | null>(null);
  const [enabledChannels, setEnabledChannels] = useState<EnabledChannel[]>([]);
  const [sendingChannel, setSendingChannel] = useState<string | null>(null);
  const [sentChannels, setSentChannels] = useState<string[]>([]);

  const supabase = createClient();

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    const [vtRes, spRes, combosRes, empRes, custRes] = await Promise.all([
      supabase.from("vehicle_types").select("*").eq("tenant_id", tenant.id).order("sort_order"),
      supabase
        .from("service_prices")
        .select("service_id, vehicle_type_id, price, services(id, name)")
        .eq("tenant_id", tenant.id),
      supabase.from("combos").select("*").eq("tenant_id", tenant.id).eq("is_active", true),
      supabase.from("employees").select("id, full_name").eq("tenant_id", tenant.id).eq("is_active", true).order("full_name"),
      supabase.from("customers").select("id, full_name, phone, email").eq("tenant_id", tenant.id).order("full_name"),
    ]);

    setVehicleTypes((vtRes.data as VehicleType[]) ?? []);
    setServicePrices((spRes.data as unknown as ServicePrice[]) ?? []);
    setCombos((combosRes.data as Combo[]) ?? []);
    setEmployees((empRes.data as Employee[]) ?? []);
    setCustomers((custRes.data as Customer[]) ?? []);
  }

  const availableServices = servicePrices.filter(
    (sp) => sp.vehicle_type_id === selectedVehicle
  );

  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  const total = Math.max(0, subtotal - discount);

  function addToCart(item: CartItem) {
    setCart((prev) => [...prev, { ...item, id: crypto.randomUUID() }]);
  }

  function removeFromCart(id: string) {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }

  function resetPOS() {
    setCart([]);
    setLicensePlate("");
    setSelectedVehicle("");
    setSelectedEmployee("");
    setSelectedCustomer("");
    setCustomerSearch("");
    setDiscount(0);
    setCustomerPhone("");
    setCustomerEmail("");
    setCompletedTicket(null);
    setEnabledChannels([]);
    setSentChannels([]);
    setShowReceipt(false);
    setShowInvoiceModal(false);
    setInvoiceCdc(null);
    setInvoiceReceptor({ nombre: "", ruc: "", tipoDocumento: 5, numeroDocumento: "", email: "" });
    setRucError(null);
  }

  function selectCustomer(c: Customer) {
    setSelectedCustomer(c.id);
    setCustomerSearch(c.full_name);
    if (c.phone) setCustomerPhone(c.phone);
    if (c.email) setCustomerEmail(c.email);
  }

  async function sendNotification(channel: string, ticketId: string) {
    const recipient = channel === "email" ? customerEmail : customerPhone;
    if (!recipient.trim()) {
      toast.error(`Ingresá el ${channel === "email" ? "email" : "teléfono"} del cliente`);
      return;
    }

    setSendingChannel(channel);
    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, tenantId: tenant.id, channel, recipient }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(`Error al enviar por ${channel}: ${json.error}`);
      } else {
        toast.success(`Notificación enviada por ${CHANNEL_LABEL[channel] ?? channel} ✓`);
        setSentChannels((prev) => [...prev, channel]);
      }
    } catch {
      toast.error("Error de conexión al enviar notificación");
    } finally {
      setSendingChannel(null);
    }
  }

  async function checkout() {
    if (cart.length === 0) {
      toast.error("Agregá al menos un servicio");
      return;
    }
    if (!selectedVehicle) {
      toast.error("Seleccioná un tipo de vehículo");
      return;
    }

    setLoading(true);

    // Get branch
    const { data: branch } = await supabase
      .from("branches")
      .select("id")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .single();

    if (!branch) {
      toast.error("No hay sucursal activa configurada");
      setLoading(false);
      return;
    }

    // Generate ticket number
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const { count } = await supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenant.id)
      .eq("branch_id", branch.id)
      .gte("created_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString());

    const ticketNumber = `T-${today}-${String((count ?? 0) + 1).padStart(3, "0")}`;

    // Create ticket
    const { data: ticket, error } = await supabase
      .from("tickets")
      .insert({
        tenant_id: tenant.id,
        branch_id: branch.id,
        ticket_number: ticketNumber,
        vehicle_type_id: selectedVehicle,
        license_plate: licensePlate || null,
        customer_id: selectedCustomer || null,
        subtotal,
        discount,
        total,
        payment_method: paymentMethod,
        payment_status: "paid",
        cashier_id: selectedEmployee || null,
      })
      .select()
      .single();

    if (error || !ticket) {
      toast.error("Error al crear el ticket");
      setLoading(false);
      return;
    }

    // Create ticket items
    await supabase.from("ticket_items").insert(
      cart.map((item) => ({
        ticket_id: ticket.id,
        tenant_id: tenant.id,
        type: item.type,
        reference_id: item.referenceId,
        name: item.name,
        price: item.price,
        quantity: 1,
      }))
    );

    toast.success(`Ticket ${ticketNumber} creado — Gs. ${Math.round(total).toLocaleString("es-PY")}`);
    setLoading(false);

    // Handle notifications
    if (notificationsEnabled) {
      // Load enabled channels
      const { data: channels } = await supabase
        .from("notification_settings")
        .select("channel, auto_send")
        .eq("tenant_id", tenant.id)
        .eq("enabled", true);

      const activeChannels = (channels as EnabledChannel[]) ?? [];
      setEnabledChannels(activeChannels);
      setCompletedTicket({
        id: ticket.id, number: ticketNumber, total, subtotal, discount,
        paymentMethod, licensePlate,
        vehicleName: vehicleTypes.find((v) => v.id === selectedVehicle)?.name ?? "",
        items: cart.map((i) => ({ name: i.name, price: i.price })),
        createdAt: new Date(),
      });

      // Auto-send channels
      for (const ch of activeChannels) {
        if (ch.auto_send) {
          const recipient = ch.channel === "email" ? customerEmail : customerPhone;
          if (recipient.trim()) {
            setSendingChannel(ch.channel);
            try {
              const res = await fetch("/api/notifications/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ticketId: ticket.id,
                  tenantId: tenant.id,
                  channel: ch.channel,
                  recipient,
                }),
              });
              if (res.ok) {
                toast.success(`Notificación enviada por ${CHANNEL_LABEL[ch.channel]} ✓`);
                setSentChannels((prev) => [...prev, ch.channel]);
              }
            } catch {
              // silent fail on auto-send
            } finally {
              setSendingChannel(null);
            }
          }
        }
      }
    } else {
      // No notification module — show receipt then reset
      setCompletedTicket({
        id: ticket.id, number: ticketNumber, total, subtotal, discount,
        paymentMethod, licensePlate,
        vehicleName: vehicleTypes.find((v) => v.id === selectedVehicle)?.name ?? "",
        items: cart.map((i) => ({ name: i.name, price: i.price })),
        createdAt: new Date(),
      });
    }
  }

  async function lookupRuc(ruc: string) {
    const clean = ruc.replace(/\s/g, "");
    if (clean.length < 5) return;
    setLookingUpRuc(true);
    setRucError(null);
    try {
      const res = await fetch(`/api/sifen/ruc/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setRucError(data.error ?? "RUC no encontrado");
        setInvoiceReceptor((p) => ({ ...p, nombre: "" }));
      } else {
        setInvoiceReceptor((p) => ({ ...p, nombre: data.razonSocial }));
        setRucError(data.activo ? null : "RUC inactivo en SET");
      }
    } catch {
      setRucError("Error al consultar RUC");
    } finally {
      setLookingUpRuc(false);
    }
  }

  async function emitInvoice() {
    if (!completedTicket) return;
    setEmittingInvoice(true);
    try {
      const res = await fetch("/api/sifen/emit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: completedTicket.id,
          tenantId: tenant.id,
          receptor: {
            nombre:          invoiceReceptor.nombre  || undefined,
            ruc:             invoiceReceptor.ruc     || undefined,
            tipoDocumento:   invoiceReceptor.tipoDocumento,
            numeroDocumento: invoiceReceptor.numeroDocumento || undefined,
            email:           invoiceReceptor.email   || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(`Error al emitir factura: ${data.error}`);
      } else if (data.pending) {
        toast.info("Factura enviada. Se procesará en breve — verificá en historial de tickets.");
        setShowInvoiceModal(false);
      } else {
        setInvoiceCdc(data.cdc);
        toast.success(`Factura ${data.invoiceNumber} aprobada por SIFEN`);
        setShowInvoiceModal(false);
      }
    } catch {
      toast.error("Error de conexión al emitir factura");
    } finally {
      setEmittingInvoice(false);
    }
  }

  // ─── Post-checkout success panel ──────────────────────────────────────────
  if (completedTicket) {
    const manualChannels = enabledChannels.filter((c) => !c.auto_send);
    const autoChannels = enabledChannels.filter((c) => c.auto_send);
    const needsPhone = enabledChannels.some((c) => c.channel !== "email");
    const needsEmail = enabledChannels.some((c) => c.channel === "email");

    return (
      <>
      <div className="flex h-full items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 max-w-md w-full text-center">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-1">¡Cobro registrado!</h2>
          <p className="text-gray-500 text-sm mb-1">{completedTicket.number}</p>
          <p className="text-3xl font-bold text-primary mb-6">
            Gs. {Math.round(completedTicket.total).toLocaleString("es-PY")}
          </p>

          {enabledChannels.length > 0 && (
            <div className="text-left mb-6">
              <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <BellRing className="w-4 h-4 text-primary" />
                Avisar al cliente
              </p>

              {/* Contact inputs */}
              <div className="space-y-2 mb-4">
                {needsPhone && (
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+549XXXXXXXXXX (WhatsApp / SMS)"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                )}
                {needsEmail && (
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="email@cliente.com"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                )}
              </div>

              {/* Auto-sent channels */}
              {autoChannels.length > 0 && (
                <div className="space-y-2 mb-2">
                  {autoChannels.map((ch) => (
                    <div
                      key={ch.channel}
                      className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm"
                    >
                      <span className="text-gray-700">{CHANNEL_LABEL[ch.channel]}</span>
                      {sentChannels.includes(ch.channel) ? (
                        <span className="text-green-600 font-medium text-xs">Enviado ✓</span>
                      ) : sendingChannel === ch.channel ? (
                        <Loader2 className="w-4 h-4 animate-spin text-green-500" />
                      ) : (
                        <span className="text-gray-400 text-xs">Auto-envío</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Manual channels */}
              {manualChannels.map((ch) => (
                <button
                  key={ch.channel}
                  onClick={() => sendNotification(ch.channel, completedTicket.id)}
                  disabled={sendingChannel === ch.channel || sentChannels.includes(ch.channel)}
                  className="w-full flex items-center justify-between border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors mb-2"
                >
                  <span>{CHANNEL_LABEL[ch.channel]}</span>
                  {sentChannels.includes(ch.channel) ? (
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                  ) : sendingChannel === ch.channel ? (
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  ) : (
                    <BellRing className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Factura emitida — link KuDE */}
          {invoiceCdc && (
            <a
              href={`/api/sifen/kude/${invoiceCdc}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-green-50 border border-green-200 text-green-700 py-2 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors mb-3"
            >
              <FileText className="w-4 h-4" /> Descargar KuDE (PDF)
            </a>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setShowReceipt(true)}
              className="flex-1 flex items-center justify-center gap-2 border border-gray-200 text-gray-700 py-2.5 rounded-lg font-medium text-sm hover:bg-gray-50 transition-colors"
            >
              <Printer className="w-4 h-4" /> Comprobante
            </button>
            {!invoiceCdc && (
              <button
                onClick={() => setShowInvoiceModal(true)}
                className="flex-1 flex items-center justify-center gap-2 border border-blue-200 text-blue-600 py-2.5 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors"
              >
                <FileText className="w-4 h-4" /> Factura
              </button>
            )}
            <button
              onClick={resetPOS}
              className="flex-1 bg-primary text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors"
            >
              Nueva venta
            </button>
          </div>
        </div>
      </div>

      {/* Modal factura electrónica */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500" /> Emitir Factura Electrónica
              </h3>
              <button onClick={() => setShowInvoiceModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-500">
                Dejá los campos vacíos para emitir como cliente <strong>innominado</strong>. Si el cliente tiene RUC, completá el RUC y razón social.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre / Razón social</label>
                <input
                  value={invoiceReceptor.nombre}
                  onChange={(e) => setInvoiceReceptor((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Sin nombre"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">RUC (con DV)</label>
                  <div className="relative">
                    <input
                      value={invoiceReceptor.ruc}
                      onChange={(e) => {
                        setInvoiceReceptor((p) => ({ ...p, ruc: e.target.value }));
                        setRucError(null);
                      }}
                      onBlur={(e) => { if (e.target.value) lookupRuc(e.target.value); }}
                      placeholder="12345678-9"
                      className={`w-full px-3 py-2 pr-8 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${rucError ? "border-red-300" : "border-gray-200"}`}
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">
                      {lookingUpRuc
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : invoiceReceptor.ruc && !rucError
                        ? <Search className="w-3.5 h-3.5 text-green-500" />
                        : <Search className="w-3.5 h-3.5" />
                      }
                    </div>
                  </div>
                  {rucError && <p className="text-xs text-red-500 mt-1">{rucError}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cédula (si no tiene RUC)</label>
                  <input
                    value={invoiceReceptor.numeroDocumento}
                    onChange={(e) => setInvoiceReceptor((p) => ({ ...p, numeroDocumento: e.target.value }))}
                    placeholder="1234567"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email del receptor</label>
                <input
                  type="email"
                  value={invoiceReceptor.email}
                  onChange={(e) => setInvoiceReceptor((p) => ({ ...p, email: e.target.value }))}
                  placeholder="cliente@email.com (opcional)"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowInvoiceModal(false)}
                  className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={emitInvoice}
                  disabled={emittingInvoice}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {emittingInvoice ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  {emittingInvoice ? "Emitiendo..." : "Emitir factura"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal comprobante */}
      {showReceipt && completedTicket && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm print:rounded-none print:shadow-none print:max-w-full">
            {/* Header no imprimible */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 print:hidden">
              <h3 className="font-semibold text-gray-900">Comprobante</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 text-sm bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-primary/90"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir
                </button>
                <button onClick={() => setShowReceipt(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Contenido del comprobante */}
            <div className="p-6 font-mono text-xs space-y-3" id="receipt-content">
              <div className="text-center space-y-0.5">
                <p className="font-bold text-base text-gray-900">{tenant.name}</p>
                <p className="text-gray-500">Comprobante de servicio</p>
                <p className="text-gray-400">{completedTicket.createdAt.toLocaleDateString("es-PY")} {completedTicket.createdAt.toLocaleTimeString("es-PY", { hour: "2-digit", minute: "2-digit" })}</p>
              </div>

              <div className="border-t border-dashed border-gray-300 pt-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Ticket N°</span>
                  <span className="font-semibold">{completedTicket.number}</span>
                </div>
                {completedTicket.vehicleName && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Vehículo</span>
                    <span>{completedTicket.vehicleName}</span>
                  </div>
                )}
                {completedTicket.licensePlate && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Patente</span>
                    <span className="font-semibold">{completedTicket.licensePlate}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-gray-300 pt-3 space-y-1.5">
                {completedTicket.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-gray-700 truncate flex-1 mr-2">{item.name}</span>
                    <span>Gs. {Math.round(item.price).toLocaleString("es-PY")}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-gray-300 pt-3 space-y-1">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span>Gs. {Math.round(completedTicket.subtotal).toLocaleString("es-PY")}</span>
                </div>
                {completedTicket.discount > 0 && (
                  <div className="flex justify-between text-red-500">
                    <span>Descuento</span>
                    <span>-Gs. {Math.round(completedTicket.discount).toLocaleString("es-PY")}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-gray-900 pt-1 border-t border-dashed border-gray-300">
                  <span>TOTAL</span>
                  <span>Gs. {Math.round(completedTicket.total).toLocaleString("es-PY")}</span>
                </div>
                <div className="flex justify-between text-gray-500 pt-1">
                  <span>Forma de pago</span>
                  <span className="capitalize">{completedTicket.paymentMethod === "cash" ? "Efectivo" : completedTicket.paymentMethod === "card" ? "Tarjeta" : "Transferencia"}</span>
                </div>
              </div>

              <div className="text-center text-gray-400 border-t border-dashed border-gray-300 pt-3">
                ¡Gracias por su preferencia!
              </div>
            </div>
          </div>
        </div>
      )}
      </>
    );
  }

  // ─── Normal POS view ───────────────────────────────────────────────────────
  return (
    <div className="flex h-full">
      {/* Left: vehicle + services */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Caja / POS</h1>
          <a
            href={`/t/${slug}/caja/tickets`}
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Ver tickets <ChevronRight className="w-3 h-3" />
          </a>
        </div>

        {/* Vehicle type */}
        <div className="mb-5">
          <p className="text-sm font-medium text-gray-700 mb-2">Tipo de vehículo</p>
          <div className="flex gap-2 flex-wrap">
            {vehicleTypes.map((vt) => (
              <button
                key={vt.id}
                onClick={() => setSelectedVehicle(vt.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  selectedVehicle === vt.id
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-gray-700 border-gray-200 hover:border-primary"
                }`}
              >
                {vt.icon} {vt.name}
              </button>
            ))}
          </div>
        </div>

        {/* Customer search */}
        <div className="mb-5 relative">
          <p className="text-sm font-medium text-gray-700 mb-2">
            <UserSearch className="w-4 h-4 inline mr-1 text-gray-400" />
            Cliente (opcional)
          </p>
          <div className="flex gap-2">
            <input
              value={customerSearch}
              onChange={(e) => {
                setCustomerSearch(e.target.value);
                if (!e.target.value) { setSelectedCustomer(""); setCustomerPhone(""); setCustomerEmail(""); }
              }}
              placeholder="Buscar por nombre..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {selectedCustomer && (
              <button onClick={() => { setSelectedCustomer(""); setCustomerSearch(""); setCustomerPhone(""); setCustomerEmail(""); }} className="text-gray-400 hover:text-gray-600 px-2">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {customerSearch.length >= 2 && !selectedCustomer && (
            <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {customers
                .filter((c) => c.full_name.toLowerCase().includes(customerSearch.toLowerCase()))
                .slice(0, 8)
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => selectCustomer(c)}
                    className="w-full text-left px-4 py-2.5 hover:bg-gray-50 transition-colors"
                  >
                    <p className="text-sm font-medium text-gray-800">{c.full_name}</p>
                    <p className="text-xs text-gray-400">{c.phone ?? c.email ?? "Sin contacto"}</p>
                  </button>
                ))}
              {customers.filter((c) => c.full_name.toLowerCase().includes(customerSearch.toLowerCase())).length === 0 && (
                <div className="px-4 py-3 text-sm text-gray-400">Sin resultados</div>
              )}
            </div>
          )}
          {selectedCustomer && (
            <p className="text-xs text-green-600 mt-1">
              ✓ {customerPhone && `Tel: ${customerPhone}`}{customerPhone && customerEmail && " · "}{customerEmail && `Email: ${customerEmail}`}
            </p>
          )}
        </div>

        {/* License plate */}
        <div className="mb-5">
          <p className="text-sm font-medium text-gray-700 mb-2">Patente (opcional)</p>
          <input
            value={licensePlate}
            onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
            className="input-field w-48"
            placeholder="ABC 123"
          />
        </div>

        {/* Employee (for commissions) */}
        <div className="mb-5">
          <p className="text-sm font-medium text-gray-700 mb-2">Empleado que atiende</p>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
          >
            <option value="">— Sin asignar —</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.full_name}</option>
            ))}
          </select>
        </div>

        {/* Services */}
        {selectedVehicle && (
          <div className="mb-5">
            <p className="text-sm font-medium text-gray-700 mb-2">Servicios disponibles</p>
            {availableServices.length === 0 ? (
              <p className="text-sm text-gray-400">No hay servicios con precio para este tipo de vehículo.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {availableServices.map((sp) => (
                  <button
                    key={sp.service_id}
                    onClick={() =>
                      addToCart({
                        id: "",
                        name: sp.services.name,
                        price: sp.price,
                        type: "service",
                        referenceId: sp.service_id,
                      })
                    }
                    className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 text-sm hover:border-primary hover:bg-primary/5 transition-colors text-left"
                  >
                    <span className="font-medium text-gray-800">{sp.services.name}</span>
                    <span className="text-primary font-semibold">Gs. {Math.round(sp.price).toLocaleString("es-PY")}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Combos */}
        {combos.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Combos</p>
            <div className="grid grid-cols-2 gap-2">
              {combos.map((combo) => (
                <button
                  key={combo.id}
                  onClick={() =>
                    addToCart({
                      id: "",
                      name: combo.name,
                      price: combo.price,
                      type: "combo",
                      referenceId: combo.id,
                    })
                  }
                  className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 text-sm hover:border-primary hover:bg-primary/5 transition-colors text-left"
                >
                  <span className="font-medium text-gray-800">{combo.name}</span>
                  <span className="text-primary font-semibold">Gs. {Math.round(combo.price).toLocaleString("es-PY")}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: cart */}
      <div className="w-80 bg-white border-l border-gray-100 flex flex-col">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Receipt className="w-4 h-4" />
            Ticket actual
          </h2>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {cart.length === 0 ? (
            <p className="text-sm text-gray-400 text-center mt-8">
              Seleccioná vehículo y agrega servicios
            </p>
          ) : (
            <div className="space-y-2">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{item.name}</p>
                    <p className="text-xs text-primary">Gs. {Math.round(item.price).toLocaleString("es-PY")}</p>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-gray-300 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-gray-100 space-y-4">
          {/* Discount */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Descuento</span>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-24 text-right px-2 py-1 border border-gray-200 rounded text-sm"
            />
          </div>

          {/* Totals */}
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>Gs. {Math.round(subtotal).toLocaleString("es-PY")}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-red-500">
                <span>Descuento</span>
                <span>-Gs. {Math.round(discount).toLocaleString("es-PY")}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-gray-900 text-base pt-1 border-t border-gray-100">
              <span>Total</span>
              <span>Gs. {Math.round(total).toLocaleString("es-PY")}</span>
            </div>
          </div>

          {/* Notification contact (pre-fill) */}
          {notificationsEnabled && (
            <div className="space-y-2 pt-1 border-t border-gray-100">
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <BellRing className="w-3 h-3" /> Contacto para notificar (opcional)
              </p>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+549XXXXXXXXXX"
                className="w-full px-2 py-1.5 border border-gray-200 rounded text-xs"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="email@cliente.com"
                className="w-full px-2 py-1.5 border border-gray-200 rounded text-xs"
              />
            </div>
          )}

          {/* Payment method */}
          <div>
            <p className="text-xs text-gray-500 mb-1">Método de pago</p>
            <div className="flex gap-1">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.value}
                  onClick={() => setPaymentMethod(pm.value)}
                  className={`flex-1 py-1.5 rounded text-xs font-medium border transition-colors ${
                    paymentMethod === pm.value
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-gray-600 border-gray-200"
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={checkout}
            disabled={loading || cart.length === 0}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {loading ? "Procesando..." : "Cobrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
