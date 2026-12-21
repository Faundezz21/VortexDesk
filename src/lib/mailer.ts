import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST ?? "localhost";
const smtpPort = Number(process.env.SMTP_PORT ?? "1025");
const smtpFrom = process.env.SMTP_FROM ?? "VortexDesk <noreply@vortexdesk.local>";

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: false,
});

export interface TicketEmailPayload {
  to: string;
  subject: string;
  ticketNumber: number;
  ticketTitle: string;
  ticketId: string;
  heading: string;
  bodyText: string;
}

/**
 * Envía un correo de notificación al servidor SMTP local (Mailpit en localhost:1025).
 * No lanza excepción si el servidor SMTP no está disponible para no bloquear el flujo.
 */
export async function sendTicketNotification(
  payload: TicketEmailPayload
): Promise<void> {
  const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000";
  const ticketUrl = `${baseUrl}/tickets/${payload.ticketId}`;

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">
        VortexDesk · Ticket #${payload.ticketNumber}
      </div>
      <h2 style="margin: 8px 0 12px; color: #0f172a;">${payload.heading}</h2>
      <p style="margin: 0 0 8px; font-weight: 600; color: #1e293b;">${payload.ticketTitle}</p>
      <p style="margin: 0 0 20px; color: #475569; line-height: 1.5; white-space: pre-wrap;">${payload.bodyText}</p>
      <a href="${ticketUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 14px; font-weight: 500;">
        Ver Ticket en VortexDesk
      </a>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: payload.to,
      subject: payload.subject,
      text: `${payload.heading}\n\nTicket #${payload.ticketNumber}: ${payload.ticketTitle}\n\n${payload.bodyText}\n\nVer en: ${ticketUrl}`,
      html,
    });
  } catch (error) {
    console.warn("[Mailpit] No se pudo enviar la notificación por correo:", error);
  }
}
