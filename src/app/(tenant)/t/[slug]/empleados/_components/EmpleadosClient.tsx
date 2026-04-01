"use client";

import { useState } from "react";
import { Settings2, BarChart3, Plus, X, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import ComisionModal from "./ComisionModal";
import type { EmployeeCommissionRule } from "@/actions/comisiones";
import { createEmployee } from "@/actions/empleados";

type Employee = {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  branches: { name: string } | null;
};

type Branch = { id: string; name: string };

interface Props {
  tenantId: string;
  slug: string;
  employees: Employee[];
  commissions: EmployeeCommissionRule[];
  branches: Branch[];
}

const ROLES = [
  { value: "employee", label: "Empleado" },
  { value: "cashier",  label: "Cajero" },
  { value: "manager",  label: "Encargado" },
];

const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

export default function EmpleadosClient({ tenantId, slug, employees, commissions, branches }: Props) {
  const [modalEmployee, setModalEmployee] = useState<Employee | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "", phone: "", role: "employee",
    branch_id: "", salary: "", hired_at: "",
  });

  const getCommission = (employeeId: string) =>
    commissions.find((c) => c.employee_id === employeeId) ?? null;

  function resetForm() {
    setForm({ full_name: "", phone: "", role: "employee", branch_id: "", salary: "", hired_at: "" });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name.trim()) return;
    setSaving(true);
    const result = await createEmployee(tenantId, slug, {
      full_name: form.full_name.trim(),
      phone:     form.phone || undefined,
      role:      form.role,
      branch_id: form.branch_id || undefined,
      salary:    form.salary ? parseFloat(form.salary) : undefined,
      hired_at:  form.hired_at || undefined,
    });
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Empleado creado");
      setShowNew(false);
      resetForm();
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Empleados</h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/t/${slug}/empleados/comisiones`}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            Comisiones
          </Link>
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo empleado
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr className="text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-6 py-3 text-left">Nombre</th>
              <th className="px-6 py-3 text-left">Rol</th>
              <th className="px-6 py-3 text-left">Sucursal</th>
              <th className="px-6 py-3 text-left">Teléfono</th>
              <th className="px-6 py-3 text-left">Comisión</th>
              <th className="px-6 py-3 text-left">Estado</th>
              <th className="px-6 py-3 text-left"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {employees.map((emp) => {
              const commission = getCommission(emp.id);
              return (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{emp.full_name}</td>
                  <td className="px-6 py-3 text-sm text-gray-500 capitalize">{emp.role}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{emp.branches?.name ?? "Todas"}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{emp.phone ?? "—"}</td>
                  <td className="px-6 py-3 text-sm">
                    {commission ? (
                      <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full text-xs font-medium">
                        {commission.type === "percentage"
                          ? `${commission.value}%`
                          : fmt(commission.value) + "/ticket"}
                      </span>
                    ) : (
                      <span className="text-gray-300 text-xs">Sin comisión</span>
                    )}
                  </td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${emp.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {emp.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <button
                      onClick={() => setModalEmployee(emp)}
                      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary border border-gray-200 hover:border-primary px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      Comisión
                    </button>
                  </td>
                </tr>
              );
            })}
            {employees.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-gray-400 text-sm">
                  No hay empleados registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal nuevo empleado */}
      {showNew && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Nuevo empleado</h2>
              <button onClick={() => { setShowNew(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
                <input
                  value={form.full_name}
                  onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                  required
                  placeholder="Juan Pérez"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+595 9xx xxxxxx"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {branches.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sucursal</label>
                  <select
                    value={form.branch_id}
                    onChange={(e) => setForm((p) => ({ ...p, branch_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 bg-white"
                  >
                    <option value="">Todas las sucursales</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salario (Gs.)</label>
                  <input
                    type="number"
                    value={form.salary}
                    onChange={(e) => setForm((p) => ({ ...p, salary: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de ingreso</label>
                  <input
                    type="date"
                    value={form.hired_at}
                    onChange={(e) => setForm((p) => ({ ...p, hired_at: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowNew(false); resetForm(); }}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Commission modal */}
      {modalEmployee && (
        <ComisionModal
          tenantId={tenantId}
          employee={modalEmployee}
          existing={getCommission(modalEmployee.id)}
          onClose={() => setModalEmployee(null)}
        />
      )}
    </>
  );
}
