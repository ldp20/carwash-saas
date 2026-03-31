/**
 * Helper para envío de emails transaccionales via Resend.
 * https://resend.com — API key en RESEND_API_KEY
 *
 * Si no está configurado, los envíos simplemente se loguean (no fallan).
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL     = process.env.EMAIL_FROM ?? "CarWash SaaS <noreply@carwashsaas.com>";
const APP_URL        = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

async function sendEmail(to: string, subject: string, html: string) {
  if (!RESEND_API_KEY) {
    console.log(`[EMAIL SIMULADO] Para: ${to} | Asunto: ${subject}`);
    return { success: true };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, html }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("[EMAIL ERROR]", err);
    return { success: false, error: err.message };
  }
  return { success: true };
}

// ─── Templates ────────────────────────────────────────────────────────────────

export async function sendWelcomeEmail(params: {
  email: string;
  ownerName: string;
  businessName: string;
  planLabel: string;
  slug: string;
}) {
  const loginUrl = `${APP_URL}/login`;

  const html = `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">

    <!-- Header -->
    <div style="background:#2563eb;padding:32px 40px;text-align:center;">
      <div style="width:48px;height:48px;background:rgba(255,255,255,0.2);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
        <span style="font-size:24px;">🚗</span>
      </div>
      <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;">¡Bienvenido a CarWash SaaS!</h1>
    </div>

    <!-- Body -->
    <div style="padding:36px 40px;">
      <p style="color:#374151;font-size:16px;margin:0 0 16px;">
        Hola <strong>${params.ownerName}</strong>,
      </p>
      <p style="color:#6b7280;font-size:15px;line-height:1.6;margin:0 0 24px;">
        Tu cuenta para <strong>${params.businessName}</strong> fue creada exitosamente con el plan
        <strong>${params.planLabel}</strong>. Ya podés comenzar a gestionar tu lavadero.
      </p>

      <!-- CTA -->
      <div style="text-align:center;margin:32px 0;">
        <a href="${loginUrl}"
           style="background:#2563eb;color:#ffffff;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Ingresar a mi cuenta →
        </a>
      </div>

      <!-- Steps -->
      <div style="background:#f9fafb;border-radius:10px;padding:20px 24px;margin-bottom:24px;">
        <p style="color:#374151;font-size:14px;font-weight:600;margin:0 0 12px;">Primeros pasos recomendados:</p>
        <ol style="color:#6b7280;font-size:14px;line-height:1.8;margin:0;padding-left:20px;">
          <li>Configurá tus servicios y precios en <strong>Servicios</strong></li>
          <li>Registrá tu primer vehículo en <strong>Caja / POS</strong></li>
          <li>Agregá tus clientes frecuentes en <strong>Clientes</strong></li>
        </ol>
      </div>

      <p style="color:#9ca3af;font-size:13px;line-height:1.6;margin:0;">
        Si tenés alguna duda, respondé este email y te ayudamos.
      </p>
    </div>

    <!-- Footer -->
    <div style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="color:#9ca3af;font-size:12px;margin:0;">
        © ${new Date().getFullYear()} CarWash SaaS · ${APP_URL}
      </p>
    </div>
  </div>
</body>
</html>`;

  return sendEmail(params.email, "¡Bienvenido a CarWash SaaS! Tu cuenta está lista 🚗", html);
}

export async function sendPaymentReminderEmail(params: {
  email: string;
  ownerName: string;
  businessName: string;
  planLabel: string;
  nextPaymentAt: string;
  daysLeft: number;
}) {
  const renewUrl = `${APP_URL}/login`;
  const fecha = new Date(params.nextPaymentAt).toLocaleDateString("es-PY", {
    day: "numeric", month: "long", year: "numeric",
  });

  const isOverdue = params.daysLeft < 0;
  const urgencyColor = isOverdue ? "#dc2626" : params.daysLeft <= 3 ? "#ea580c" : "#2563eb";
  const urgencyText  = isOverdue
    ? "⚠️ Tu suscripción está vencida"
    : params.daysLeft === 0
    ? "⏰ Tu suscripción vence hoy"
    : `🔔 Tu suscripción vence en ${params.daysLeft} día${params.daysLeft > 1 ? "s" : ""}`;

  const html = `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:${urgencyColor};padding:28px 40px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">${urgencyText}</h1>
    </div>
    <div style="padding:36px 40px;">
      <p style="color:#374151;font-size:16px;margin:0 0 16px;">Hola <strong>${params.ownerName}</strong>,</p>
      <p style="color:#6b7280;font-size:15px;line-height:1.6;margin:0 0 24px;">
        ${isOverdue
          ? `Tu suscripción de <strong>${params.businessName}</strong> (Plan ${params.planLabel}) venció el <strong>${fecha}</strong>. Para seguir usando el sistema, renová tu plan.`
          : `La suscripción de <strong>${params.businessName}</strong> (Plan ${params.planLabel}) vence el <strong>${fecha}</strong>. Asegurate de tener el pago al día para continuar sin interrupciones.`
        }
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${renewUrl}" style="background:${urgencyColor};color:#ffffff;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Renovar mi suscripción →
        </a>
      </div>
    </div>
    <div style="background:#f9fafb;padding:16px 40px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="color:#9ca3af;font-size:12px;margin:0;">© ${new Date().getFullYear()} CarWash SaaS</p>
    </div>
  </div>
</body>
</html>`;

  const subject = isOverdue
    ? `⚠️ Tu suscripción de ${params.businessName} está vencida`
    : `🔔 Tu suscripción vence en ${params.daysLeft} día${params.daysLeft > 1 ? "s" : ""}`;

  return sendEmail(params.email, subject, html);
}

export async function sendInvitationEmail(params: {
  email: string;
  businessName: string;
  role: string;
  inviteUrl: string;
}) {
  const ROLE_LABELS: Record<string, string> = {
    admin:    "Administrador",
    employee: "Empleado",
    cashier:  "Cajero",
  };

  const html = `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:#2563eb;padding:28px 40px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">Te invitaron a unirte 🚗</h1>
    </div>
    <div style="padding:36px 40px;">
      <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 20px;">
        Fuiste invitado a colaborar en <strong>${params.businessName}</strong>
        como <strong>${ROLE_LABELS[params.role] ?? params.role}</strong> en CarWash SaaS.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${params.inviteUrl}"
           style="background:#2563eb;color:#ffffff;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Aceptar invitación →
        </a>
      </div>
      <p style="color:#9ca3af;font-size:12px;text-align:center;">
        Este link expira en 7 días. Si no esperabas esta invitación, podés ignorar este email.
      </p>
    </div>
  </div>
</body>
</html>`;

  return sendEmail(params.email, `Invitación para unirte a ${params.businessName}`, html);
}

export async function sendSuspensionEmail(params: {
  email: string;
  ownerName: string;
  businessName: string;
}) {
  const html = `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
    <div style="background:#dc2626;padding:28px 40px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">Cuenta suspendida</h1>
    </div>
    <div style="padding:36px 40px;">
      <p style="color:#374151;font-size:16px;margin:0 0 16px;">Hola <strong>${params.ownerName}</strong>,</p>
      <p style="color:#6b7280;font-size:15px;line-height:1.6;margin:0 0 24px;">
        La cuenta de <strong>${params.businessName}</strong> fue suspendida por falta de pago.
        Para reactivarla, contactá a nuestro equipo o realizá el pago pendiente.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${APP_URL}/login" style="background:#2563eb;color:#ffffff;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          Reactivar mi cuenta →
        </a>
      </div>
    </div>
  </div>
</body>
</html>`;

  return sendEmail(params.email, `Cuenta suspendida — ${params.businessName}`, html);
}
