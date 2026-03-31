"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createPurchaseOrder, type PurchaseOrderItemInput } from "@/actions/contabilidad";
import { ArrowLeft, Plus, Trash2, Loader2, ShoppingCart } from "lucide-react";
import Link from "next/link";

type Supplier = { id: string; name: string };
type Product = { id: string; name: string; unit: string | null; cost_price: number | null };

interface Props {
  slug: string;
  suppliers: Supplier[];
  products: Product[];
}

type LineItem = PurchaseOrderItemInput & { _key: string };

export default function NuevaCompraForm({ slug, suppliers, products }: Props) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { _key: crypto.randomUUID(), product_id: null, description: "", quantity: 1, unit_cost: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  function addItem() {
    setItems((prev) => [
      ...prev,
      { _key: crypto.randomUUID(), product_id: null, description: "", quantity: 1, unit_cost: 0 },
    ]);
  }

  function removeItem(key: string) {
    setItems((prev) => prev.filter((i) => i._key !== key));
  }

  function updateItem(key: string, field: keyof Omit<LineItem, "_key">, value: string | number | null) {
    setItems((prev) =>
      prev.map((i) => {
        if (i._key !== key) return i;
        const updated = { ...i, [field]: value };

        // When product is selected, pre-fill description and cost
        if (field === "product_id" && typeof value === "string" && value) {
          const p = products.find((p) => p.id === value);
          if (p) {
            updated.description = p.name;
            updated.unit_cost = p.cost_price ?? 0;
          }
        }
        return updated;
      })
    );
  }

  const total = items.reduce((s, i) => s + (i.quantity || 0) * (i.unit_cost || 0), 0);
  const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const validItems = items.filter((i) => i.description.trim() && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error("Agregá al menos un ítem con descripción y cantidad");
      return;
    }

    setSaving(true);
    const result = await createPurchaseOrder({
      supplier_id: supplierId || null,
      notes,
      expected_date: expectedDate,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      items: validItems.map(({ _key: _omit, ...i }) => i),
    });
    setSaving(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Orden de compra creada");
      router.push(`/t/${slug}/contabilidad/compras/${result.orderId}`);
    }
  }

  return (
    <div className="p-6 max-w-4xl">
      <Link
        href={`/t/${slug}/contabilidad/compras`}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Volver a Compras
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nueva orden de compra</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Header data */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Proveedor</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
            >
              <option value="">Sin proveedor</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {suppliers.length === 0 && (
              <Link
                href={`/t/${slug}/contabilidad/proveedores/nuevo`}
                className="text-xs text-primary hover:underline mt-1 inline-block"
              >
                + Crear proveedor
              </Link>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha esperada</label>
            <input
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Condiciones, referencias..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Line items */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Ítems</h2>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <Plus className="w-4 h-4" /> Agregar ítem
            </button>
          </div>

          <div className="divide-y divide-gray-50">
            {/* Table header */}
            <div className="grid grid-cols-12 gap-2 px-5 py-2 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
              <div className="col-span-3">Producto del inventario</div>
              <div className="col-span-4">Descripción</div>
              <div className="col-span-2 text-right">Cantidad</div>
              <div className="col-span-2 text-right">Costo unit.</div>
              <div className="col-span-1" />
            </div>

            {items.map((item) => (
              <div key={item._key} className="grid grid-cols-12 gap-2 px-5 py-3 items-center">
                {/* Product (optional) */}
                <div className="col-span-3">
                  <select
                    value={item.product_id ?? ""}
                    onChange={(e) => updateItem(item._key, "product_id", e.target.value || null)}
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="">— sin vincular —</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.unit ? `(${p.unit})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div className="col-span-4">
                  <input
                    value={item.description}
                    onChange={(e) => updateItem(item._key, "description", e.target.value)}
                    placeholder="Descripción del ítem"
                    required
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Quantity */}
                <div className="col-span-2">
                  <input
                    type="number"
                    min={0.01}
                    step={0.01}
                    value={item.quantity}
                    onChange={(e) => updateItem(item._key, "quantity", parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Unit cost */}
                <div className="col-span-2">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={item.unit_cost}
                    onChange={(e) => updateItem(item._key, "unit_cost", parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Remove */}
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeItem(item._key)}
                    disabled={items.length === 1}
                    className="text-gray-300 hover:text-red-500 disabled:opacity-20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Total row */}
          <div className="px-5 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
            <p className="text-sm text-gray-500">{items.length} ítem{items.length !== 1 ? "s" : ""}</p>
            <div className="text-right">
              <p className="text-xs text-gray-500">Total de la orden</p>
              <p className="text-xl font-bold text-gray-900">{fmt(total)}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Link
            href={`/t/${slug}/contabilidad/compras`}
            className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={saving || total === 0}
            className="flex items-center gap-2 bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
            Crear orden ({fmt(total)})
          </button>
        </div>
      </form>
    </div>
  );
}
