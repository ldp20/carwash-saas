"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Save, Eye, EyeOff } from "lucide-react";
import { saveFiscalConfig, type FiscalConfig } from "@/actions/configuracion";

interface Props {
  tenantId: string;
  slug: string;
  initial: Partial<FiscalConfig>;
}

export default function FiscalConfigForm({ tenantId, slug, initial }: Props) {
  const [saving, setSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [form, setForm] = useState<FiscalConfig>({
    razon_social:          initial.razon_social          ?? "",
    ruc:                   initial.ruc                   ?? "",
    direccion:             initial.direccion             ?? "",
    telefono:              initial.telefono              ?? "",
    email:                 initial.email                 ?? "",
    timbrado:              initial.timbrado              ?? "",
    fecha_inicio_timbrado: initial.fecha_inicio_timbrado ?? "",
    fecha_fin_timbrado:    initial.fecha_fin_timbrado    ?? "",
    establecimiento:       initial.establecimiento       ?? "001",
    punto_expedicion:      initial.punto_expedicion      ?? "001",
    numero_desde:          initial.numero_desde          ?? 1,
    numero_hasta:          initial.numero_hasta          ?? 999999,
    ekuatia_api_key:       initial.ekuatia_api_key       ?? "",
  });

  function set(field: keyof FiscalConfig, value: string | number) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveFiscalConfig(tenantId, slug, form);
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Configuración fiscal guardada");
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900">Configuración fiscal</h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Datos que aparecerán en los comprobantes emitidos.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {/* Datos del contribuyente */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Datos del contribuyente
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Razón social</label>
              <input
                value={form.razon_social}
                onChange={(e) => set("razon_social", e.target.value)}
                placeholder="Nombre legal del negocio"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">RUC</label>
              <input
                value={form.ruc}
                onChange={(e) => set("ruc", e.target.value)}
                placeholder="Ej: 80012345-6"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input
                value={form.telefono}
                onChange={(e) => set("telefono", e.target.value)}
                placeholder="+595 21 xxxxxx"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
              <input
                value={form.direccion}
                onChange={(e) => set("direccion", e.target.value)}
                placeholder="Calle, número, ciudad"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="facturacion@negocio.com"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Timbrado */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Timbrado
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Número de timbrado</label>
              <input
                value={form.timbrado}
                onChange={(e) => set("timbrado", e.target.value)}
                placeholder="Ej: 12345678"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vigencia desde</label>
              <input
                type="date"
                value={form.fecha_inicio_timbrado}
                onChange={(e) => set("fecha_inicio_timbrado", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vigencia hasta</label>
              <input
                type="date"
                value={form.fecha_fin_timbrado}
                onChange={(e) => set("fecha_fin_timbrado", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Numeración */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Numeración del documento
          </p>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estab.</label>
              <input
                value={form.establecimiento}
                onChange={(e) => set("establecimiento", e.target.value)}
                maxLength={3}
                placeholder="001"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pto. exp.</label>
              <input
                value={form.punto_expedicion}
                onChange={(e) => set("punto_expedicion", e.target.value)}
                maxLength={3}
                placeholder="001"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
              <input
                type="number"
                value={form.numero_desde}
                onChange={(e) => set("numero_desde", parseInt(e.target.value) || 1)}
                min={1}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
              <input
                type="number"
                value={form.numero_hasta}
                onChange={(e) => set("numero_hasta", parseInt(e.target.value) || 999999)}
                min={1}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Formato del documento: {form.establecimiento || "001"}-{form.punto_expedicion || "001"}-0000001
          </p>
        </div>

        {/* Factura Electrónica SIFEN */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Factura Electrónica (ekuatia)
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">API Key de ekuatia</label>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                value={form.ekuatia_api_key}
                onChange={(e) => set("ekuatia_api_key", e.target.value)}
                placeholder="Ingresá tu API Key de ekuatia"
                className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Obtenés tu API Key en el panel de ekuatia (neosystem.com.py). Necesaria para emitir facturas electrónicas.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Guardando..." : "Guardar configuración"}
        </button>
      </form>
    </div>
  );
}
