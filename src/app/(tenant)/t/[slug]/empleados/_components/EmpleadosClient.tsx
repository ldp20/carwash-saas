"use client";

import { useState } from "react";
import { Settings2, BarChart3 } from "lucide-react";
import Link from "next/link";
import ComisionModal from "./ComisionModal";
import type { EmployeeCommissionRule } from "@/actions/comisiones";

type Employee = {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  branches: { name: string } | null;
};

interface Props {
  tenantId: string;
  slug: string;
  employees: Employee[];
  commissions: EmployeeCommissionRule[];
}

const fmt = (n: number) => "Gs. " + Math.round(n).toLocaleString("es-PY");

export default function EmpleadosClient({ tenantId, slug, employees, commissions }: Props) {
  const [modalEmployee, setModalEmployee] = useState<Employee | null>(null);

  const getCommission = (employeeId: string) =>
    commissions.find((c) => c.employee_id === employeeId) ?? null;

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Empleados</h1>
        <Link
          href={`/t/${slug}/empleados/comisiones`}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          Liquidar comisiones
        </Link>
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
