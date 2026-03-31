"use client";

import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type Log = {
  id: string;
  channel: string;
  recipient: string;
  status: string;
  error_msg: string | null;
  sent_at: string;
};

const CHANNEL_ICONS: Record<string, string> = {
  whatsapp: "💬",
  email: "✉️",
  sms: "📱",
};

const STATUS_ICON = {
  sent: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  failed: <XCircle className="w-4 h-4 text-red-500" />,
  pending: <Clock className="w-4 h-4 text-yellow-500" />,
};

export default function NotificationLogsTable({ logs }: { logs: Log[] }) {
  if (logs.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400 bg-white rounded-xl border border-gray-200">
        <p className="text-sm">Todavía no se enviaron notificaciones</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Canal</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Destinatario</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Estado</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Hace</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {logs.map((log) => (
            <tr key={log.id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <span className="flex items-center gap-1.5">
                  <span>{CHANNEL_ICONS[log.channel] ?? "📨"}</span>
                  <span className="capitalize text-gray-700">{log.channel}</span>
                </span>
              </td>
              <td className="px-4 py-3 text-gray-600 font-mono text-xs">{log.recipient}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                  {STATUS_ICON[log.status as keyof typeof STATUS_ICON] ?? null}
                  <span
                    className={
                      log.status === "sent"
                        ? "text-green-700"
                        : log.status === "failed"
                        ? "text-red-600"
                        : "text-yellow-600"
                    }
                  >
                    {log.status === "sent" ? "Enviado" : log.status === "failed" ? "Fallido" : "Pendiente"}
                  </span>
                  {log.error_msg && (
                    <span className="text-xs text-red-400 truncate max-w-[160px]" title={log.error_msg}>
                      — {log.error_msg}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 text-gray-400 text-xs">
                {formatDistanceToNow(new Date(log.sent_at), { addSuffix: true, locale: es })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
