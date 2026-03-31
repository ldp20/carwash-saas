import ModuleGuard from "@/components/layout/ModuleGuard";
import { getSuppliers } from "@/actions/contabilidad";
import Link from "next/link";
import { ArrowLeft, Plus, Building2, Phone, Mail } from "lucide-react";

export default async function ProveedoresPage({ params }: { params: { slug: string } }) {
  const suppliers = await getSuppliers();

  return (
    <ModuleGuard moduleKey="contabilidad">
      <div className="p-6 max-w-4xl">
        <Link
          href={`/t/${params.slug}/contabilidad`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a Contabilidad
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Proveedores</h1>
            <p className="text-sm text-gray-500">{suppliers.length} proveedor{suppliers.length !== 1 ? "es" : ""} activo{suppliers.length !== 1 ? "s" : ""}</p>
          </div>
          <Link
            href={`/t/${params.slug}/contabilidad/proveedores/nuevo`}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nuevo proveedor
          </Link>
        </div>

        {suppliers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Building2 className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm mb-3">Todavía no tenés proveedores registrados</p>
            <Link
              href={`/t/${params.slug}/contabilidad/proveedores/nuevo`}
              className="text-primary text-sm hover:underline"
            >
              Agregar primer proveedor
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {suppliers.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between hover:border-gray-300 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{s.name}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {s.tax_id && (
                        <span className="text-xs text-gray-400">CUIT: {s.tax_id}</span>
                      )}
                      {s.phone && (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <Phone className="w-3 h-3" /> {s.phone}
                        </span>
                      )}
                      {s.email && (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <Mail className="w-3 h-3" /> {s.email}
                        </span>
                      )}
                    </div>
                    {s.notes && <p className="text-xs text-gray-400 mt-1 line-clamp-1">{s.notes}</p>}
                  </div>
                </div>
                <Link
                  href={`/t/${params.slug}/contabilidad/compras?supplier=${s.id}`}
                  className="text-sm text-primary hover:underline"
                >
                  Ver compras
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModuleGuard>
  );
}
