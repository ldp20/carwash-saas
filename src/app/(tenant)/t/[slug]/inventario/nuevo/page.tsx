"use client";

import ModuleGuard from "@/components/layout/ModuleGuard";
import { useTenant } from "@/context/TenantContext";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const CATEGORIES = ["Insumos", "Limpieza", "Equipos", "Herramientas", "Lubricantes", "Repuestos", "Otros"];
const UNITS = ["unidad", "litro", "kg", "metro", "par", "caja", "bolsa"];

function NuevoProductoForm({ slug }: { slug: string }) {
  const { tenant } = useTenant();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("products").insert({
      tenant_id:      tenant.id,
      name:           fd.get("name") as string,
      sku:            (fd.get("sku") as string) || null,
      category:       (fd.get("category") as string) || null,
      unit:           (fd.get("unit") as string) || null,
      stock_quantity: parseFloat(fd.get("stock_quantity") as string) || 0,
      min_stock:      parseFloat(fd.get("min_stock") as string) || 0,
      cost_price:     parseFloat(fd.get("cost_price") as string) || null,
      sale_price:     parseFloat(fd.get("sale_price") as string) || null,
      is_active:      true,
    });
    if (error) { toast.error("Error al crear producto"); setLoading(false); return; }
    toast.success("Producto creado");
    router.refresh();
    router.push(`/t/${slug}/inventario`);
  }

  return (
    <div className="p-8 max-w-lg">
      <Link href={`/t/${slug}/inventario`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </Link>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nuevo producto / equipo</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
          <input name="name" required placeholder="Ej: Shampoo para autos" className="input-field" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SKU / Código</label>
            <input name="sku" placeholder="Ej: SHAM-001" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unidad</label>
            <select name="unit" className="input-field bg-white">
              <option value="">— Elegir —</option>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
          <select name="category" className="input-field bg-white">
            <option value="">— Elegir —</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stock inicial</label>
            <input name="stock_quantity" type="number" min="0" step="0.01" defaultValue="0" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stock mínimo</label>
            <input name="min_stock" type="number" min="0" step="0.01" defaultValue="0" className="input-field" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Costo (Gs.)</label>
            <input name="cost_price" type="number" min="0" placeholder="0" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Precio venta (Gs.)</label>
            <input name="sale_price" type="number" min="0" placeholder="0" className="input-field" />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Link href={`/t/${slug}/inventario`} className="btn-secondary flex-1 text-center">Cancelar</Link>
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NuevoProductoPage({ params }: { params: { slug: string } }) {
  return <ModuleGuard moduleKey="inventario"><NuevoProductoForm slug={params.slug} /></ModuleGuard>;
}
