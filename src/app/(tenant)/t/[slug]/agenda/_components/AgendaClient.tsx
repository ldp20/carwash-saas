"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import Link from "next/link";
import { Plus, ChevronLeft, ChevronRight, Clock, Car, User } from "lucide-react";

type Appointment = {
  id: string;
  scheduled_at: string;
  license_plate: string | null;
  notes: string | null;
  status: string;
  customers: { full_name: string } | null;
  vehicle_types: { name: string } | null;
  employees: { full_name: string } | null;
};

interface Props {
  slug: string;
  initialAppointments: Appointment[];
  initialDate: string; // YYYY-MM-DD
}

const STATUS_LABELS: Record<string, string> = {
  pending:     "Pendiente",
  confirmed:   "Confirmado",
  in_progress: "En curso",
  done:        "Listo",
  cancelled:   "Cancelado",
};
const STATUS_COLORS: Record<string, string> = {
  pending:     "bg-yellow-100 text-yellow-700 border-yellow-200",
  confirmed:   "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-purple-100 text-purple-700 border-purple-200",
  done:        "bg-green-100 text-green-700 border-green-200",
  cancelled:   "bg-gray-100 text-gray-500 border-gray-200",
};
const STATUS_NEXT: Record<string, string> = {
  pending:     "confirmed",
  confirmed:   "in_progress",
  in_progress: "done",
};

export default function AgendaClient({ slug, initialAppointments, initialDate }: Props) {
  const [appointments, setAppointments] = useState(initialAppointments);
  const [date, setDate] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const supabase = createClient();

  async function loadDate(newDate: string) {
    setLoading(true);
    const start = new Date(newDate + "T00:00:00");
    const end   = new Date(newDate + "T23:59:59");
    const { data } = await supabase
      .from("appointments")
      .select("*, customers(full_name), vehicle_types(name), employees(full_name)")
      .gte("scheduled_at", start.toISOString())
      .lte("scheduled_at", end.toISOString())
      .order("scheduled_at");
    setAppointments((data as unknown as Appointment[]) ?? []);
    setDate(newDate);
    setLoading(false);
  }

  function changeDay(delta: number) {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + delta);
    loadDate(d.toISOString().slice(0, 10));
  }

  async function advanceStatus(appt: Appointment) {
    const next = STATUS_NEXT[appt.status];
    if (!next) return;
    setUpdatingId(appt.id);
    const { error } = await supabase.from("appointments").update({ status: next }).eq("id", appt.id);
    setUpdatingId(null);
    if (error) { toast.error("Error al actualizar"); return; }
    setAppointments((prev) => prev.map((a) => a.id === appt.id ? { ...a, status: next } : a));
    toast.success(`→ ${STATUS_LABELS[next]}`);
  }

  async function cancelAppt(id: string) {
    if (!confirm("¿Cancelar esta cita?")) return;
    setUpdatingId(id);
    await supabase.from("appointments").update({ status: "cancelled" }).eq("id", id);
    setUpdatingId(null);
    setAppointments((prev) => prev.map((a) => a.id === id ? { ...a, status: "cancelled" } : a));
    toast.success("Cita cancelada");
  }

  const fmt = (iso: string) => new Date(iso).toLocaleTimeString("es-PY", { hour: "2-digit", minute: "2-digit" });
  const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("es-PY", { weekday: "long", day: "numeric", month: "long" });
  const isToday = date === new Date().toISOString().slice(0, 10);

  const active = appointments.filter((a) => a.status !== "cancelled");
  const cancelled = appointments.filter((a) => a.status === "cancelled");

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Agenda</h1>
        <Link href={`/t/${slug}/agenda/nueva`} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90">
          <Plus className="w-4 h-4" /> Nueva cita
        </Link>
      </div>

      {/* Navegador de días */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => changeDay(-1)} disabled={loading} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50">
          <ChevronLeft className="w-4 h-4 text-gray-600" />
        </button>
        <div className="flex-1 text-center">
          <p className="font-semibold text-gray-900 capitalize">{fmtDate(date)}</p>
          {isToday && <span className="text-xs text-primary font-medium">Hoy</span>}
        </div>
        <button onClick={() => changeDay(1)} disabled={loading} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50">
          <ChevronRight className="w-4 h-4 text-gray-600" />
        </button>
        {!isToday && (
          <button onClick={() => loadDate(new Date().toISOString().slice(0, 10))} className="text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary/5">
            Hoy
          </button>
        )}
        <input
          type="date"
          value={date}
          onChange={(e) => loadDate(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {/* Stats del día */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {(["pending", "confirmed", "in_progress", "done"] as const).map((s) => {
          const count = appointments.filter((a) => a.status === s).length;
          return (
            <div key={s} className={`rounded-xl border px-4 py-3 ${STATUS_COLORS[s]}`}>
              <p className="text-lg font-bold">{count}</p>
              <p className="text-xs font-medium">{STATUS_LABELS[s]}</p>
            </div>
          );
        })}
      </div>

      {/* Lista de citas */}
      {loading ? (
        <div className="flex justify-center py-12 text-gray-400">Cargando...</div>
      ) : active.length === 0 && cancelled.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
          No hay citas para este día.{" "}
          <Link href={`/t/${slug}/agenda/nueva`} className="text-primary hover:underline">Crear una</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((a) => (
            <div key={a.id} className={`bg-white rounded-xl border shadow-sm p-4 ${a.status === "done" ? "opacity-70" : ""}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 text-center w-14">
                    <p className="text-lg font-bold text-primary">{fmt(a.scheduled_at)}</p>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLORS[a.status]}`}>
                        {STATUS_LABELS[a.status]}
                      </span>
                      {a.license_plate && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono">{a.license_plate}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      {a.customers && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          {a.customers.full_name}
                        </span>
                      )}
                      {a.vehicle_types && (
                        <span className="flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-gray-400" />
                          {a.vehicle_types.name}
                        </span>
                      )}
                      {a.employees && (
                        <span className="flex items-center gap-1 text-gray-400 text-xs">
                          <Clock className="w-3 h-3" />
                          {a.employees.full_name}
                        </span>
                      )}
                    </div>
                    {a.notes && <p className="text-xs text-gray-400 mt-1 italic">{a.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {STATUS_NEXT[a.status] && (
                    <button
                      onClick={() => advanceStatus(a)}
                      disabled={updatingId === a.id}
                      className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-primary/90 disabled:opacity-50 font-medium"
                    >
                      {updatingId === a.id ? "..." : `→ ${STATUS_LABELS[STATUS_NEXT[a.status]]}`}
                    </button>
                  )}
                  {a.status !== "done" && a.status !== "cancelled" && (
                    <button
                      onClick={() => cancelAppt(a.id)}
                      disabled={updatingId === a.id}
                      className="text-xs text-gray-400 hover:text-red-500 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {cancelled.length > 0 && (
            <details className="mt-4">
              <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 select-none">
                {cancelled.length} cita{cancelled.length !== 1 ? "s" : ""} cancelada{cancelled.length !== 1 ? "s" : ""}
              </summary>
              <div className="mt-2 space-y-2">
                {cancelled.map((a) => (
                  <div key={a.id} className="bg-gray-50 rounded-xl border border-gray-100 p-3 opacity-60">
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span className="font-medium w-14 text-center">{fmt(a.scheduled_at)}</span>
                      <span>{a.customers?.full_name ?? "Sin cliente"}</span>
                      <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">Cancelada</span>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
