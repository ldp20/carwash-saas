"use client";

import { useState } from "react";
import { toast } from "sonner";
import { upsertNotificationSetting, type NotificationSetting, type NotificationChannel } from "@/actions/notifications";
import { CHANNEL_INFO } from "@/lib/notifications";
import { ChevronDown, ChevronUp, Send, Loader2 } from "lucide-react";

interface Props {
  tenantId: string;
  channel: NotificationChannel;
  initialData: NotificationSetting;
}

export default function NotificationChannelCard({ tenantId, channel, initialData }: Props) {
  const info = CHANNEL_INFO[channel];
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<NotificationSetting>(initialData);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testRecipient, setTestRecipient] = useState("");

  async function handleSave() {
    setSaving(true);
    const result = await upsertNotificationSetting({ ...data, tenant_id: tenantId });
    setSaving(false);
    if (result.error) {
      toast.error(`Error: ${result.error}`);
    } else {
      toast.success("Configuración guardada");
    }
  }

  async function handleTest() {
    if (!testRecipient.trim()) {
      toast.error("Ingresá un número o email de prueba");
      return;
    }
    setTesting(true);
    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          channel,
          recipient: testRecipient.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(`Error: ${json.error}`);
      } else {
        toast.success("Notificación de prueba enviada ✓");
      }
    } catch {
      toast.error("Error de conexión al enviar prueba");
    } finally {
      setTesting(false);
    }
  }

  const statusColor = data.enabled
    ? "bg-green-100 text-green-700 border-green-200"
    : "bg-gray-100 text-gray-500 border-gray-200";

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header row */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{info.icon}</span>
          <div>
            <p className="font-semibold text-gray-900">{info.label}</p>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusColor}`}
            >
              {data.enabled ? "Activo" : "Inactivo"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Enable toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <span className="text-sm text-gray-600">Habilitar</span>
            <div
              onClick={() => setData((d) => ({ ...d, enabled: !d.enabled }))}
              className={`w-10 h-6 rounded-full transition-colors cursor-pointer relative ${
                data.enabled ? "bg-primary" : "bg-gray-200"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  data.enabled ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </div>
          </label>

          <button
            onClick={() => setOpen((o) => !o)}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            {open ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expanded config */}
      {open && (
        <div className="border-t border-gray-100 px-5 py-5 space-y-4">
          {/* API Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {channel === "email" ? "Resend API Key" : "Twilio Account SID"}
            </label>
            <input
              type="password"
              value={data.api_key ?? ""}
              onChange={(e) => setData((d) => ({ ...d, api_key: e.target.value }))}
              placeholder={info.placeholder_key}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* API Secret (Twilio only) */}
          {info.needs_secret && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Twilio Auth Token
              </label>
              <input
                type="password"
                value={data.api_secret ?? ""}
                onChange={(e) => setData((d) => ({ ...d, api_secret: e.target.value }))}
                placeholder="Tu Twilio Auth Token"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          )}

          {/* From */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {channel === "email" ? "Email de origen (remitente)" : "Número de origen"}
            </label>
            <input
              type="text"
              value={data.from_value ?? ""}
              onChange={(e) => setData((d) => ({ ...d, from_value: e.target.value }))}
              placeholder={info.placeholder_from}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {channel === "whatsapp" && (
              <p className="text-xs text-gray-400 mt-1">
                Para sandbox de Twilio usá:{" "}
                <code className="bg-gray-100 px-1 rounded">whatsapp:+14155238886</code>
              </p>
            )}
          </div>

          {/* Template */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mensaje
            </label>
            <textarea
              rows={3}
              value={data.template}
              onChange={(e) => setData((d) => ({ ...d, template: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          {/* Auto send */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <div
                onClick={() => setData((d) => ({ ...d, auto_send: !d.auto_send }))}
                className={`w-10 h-6 rounded-full transition-colors cursor-pointer relative ${
                  data.auto_send ? "bg-primary" : "bg-gray-200"
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    data.auto_send ? "translate-x-5" : "translate-x-1"
                  }`}
                />
              </div>
              <span className="text-sm text-gray-700">Envío automático al cobrar</span>
            </label>
            {!data.auto_send && (
              <span className="text-xs text-gray-400">(botón manual en la caja)</span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Guardar
            </button>

            {/* Test section */}
            <div className="flex items-center gap-2 ml-auto">
              <input
                type="text"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder={channel === "email" ? "email@prueba.com" : "+549XXXXXXXXXX"}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm w-48 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={handleTest}
                disabled={testing || !data.enabled}
                title={!data.enabled ? "Habilitá el canal primero" : "Enviar mensaje de prueba"}
                className="flex items-center gap-2 border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-40 transition-colors"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Probar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
