import { Resend } from "resend";

let _resend: Resend | null = null;
export function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

export function getFromEmail() {
  return process.env.FROM_EMAIL || "Evict ICE 250 Delaware <noreply@evictice250delaware.com>";
}

const REPLY_TO = "evictice250delaware@proton.me";

import { formatDateLong as formatDate, formatTime } from "@/lib/format";
import { generateIcsContent, googleCalUrl, getSiteUrl } from "@/lib/calendar";

export async function sendConfirmationEmail(
  to: string,
  name: string,
  slot: {
    title: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string;
    description?: string | null;
  },
  cancelToken: string,
) {
  const cancelUrl = `${getSiteUrl()}/events/cancel?token=${cancelToken}`;
  const gcalUrl = googleCalUrl(slot);
  const icsContent = generateIcsContent(slot);
  const icsBase64 = Buffer.from(icsContent).toString("base64");

  await getResend().emails.send({
    from: getFromEmail(),
    replyTo: REPLY_TO,
    to,
    subject: `You're signed up: ${slot.title}`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #1E3A8A;">You're signed up, ${name}!</h2>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid #FFD600; margin: 16px 0;">
          <p style="margin: 0 0 4px; font-weight: bold;">${slot.title}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatDate(slot.date)}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}</p>
          <p style="margin: 0; color: #555;">${slot.location}</p>
        </div>
        <p>
          <a href="${gcalUrl}" style="display: inline-block; background: #1E3A8A; color: white; padding: 10px 20px; text-decoration: none; font-weight: bold; margin-right: 8px;">Add to Google Calendar</a>
        </p>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">
          Can't make it? <a href="${cancelUrl}">Cancel your signup</a>
        </p>
      </div>
    `,
    attachments: [
      {
        filename: "event.ics",
        content: icsBase64,
        contentType: "text/calendar",
      },
    ],
  });
}

export async function sendReminderEmail(
  to: string,
  name: string,
  slot: {
    title: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string;
  },
  cancelToken: string,
) {
  const cancelUrl = `${getSiteUrl()}/events/cancel?token=${cancelToken}`;

  await getResend().emails.send({
    from: getFromEmail(),
    replyTo: REPLY_TO,
    to,
    subject: `Reminder: ${slot.title} is tomorrow`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #1E3A8A;">See you tomorrow, ${name}!</h2>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid #FFD600; margin: 16px 0;">
          <p style="margin: 0 0 4px; font-weight: bold;">${slot.title}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatDate(slot.date)}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}</p>
          <p style="margin: 0; color: #555;">${slot.location}</p>
        </div>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">
          Can't make it? <a href="${cancelUrl}">Cancel your signup</a>
        </p>
      </div>
    `,
  });
}

export async function sendCancellationNotice(
  to: string,
  name: string,
  slot: {
    title: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string;
  },
  changeType: "deleted" | "updated",
) {
  const subject =
    changeType === "deleted"
      ? `Cancelled: ${slot.title}`
      : `Updated: ${slot.title}`;

  const message =
    changeType === "deleted"
      ? "This volunteer slot has been cancelled."
      : "This volunteer slot has been updated. Please check the new details below.";

  await getResend().emails.send({
    from: getFromEmail(),
    replyTo: REPLY_TO,
    to,
    subject,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #DC2626;">${subject}</h2>
        <p>${message}</p>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid ${changeType === "deleted" ? "#DC2626" : "#FFD600"}; margin: 16px 0;">
          <p style="margin: 0 0 4px; font-weight: bold;">${slot.title}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatDate(slot.date)}</p>
          <p style="margin: 0 0 4px; color: #555;">${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}</p>
          <p style="margin: 0; color: #555;">${slot.location}</p>
        </div>
        ${changeType === "updated" ? `<p><a href="${getSiteUrl()}/events" style="color: #1E3A8A; font-weight: bold;">View updated details</a></p>` : ""}
      </div>
    `,
  });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendPendingSignatureEmail(
  to: string[],
  signer: { name: string; title: string; organization?: string; email: string },
  letterName: string,
  reviewUrl: string,
) {
  const rows = [
    ["Name", signer.name],
    ["Title or role", signer.title],
    ["Organization", signer.organization || "—"],
    ["Email", signer.email],
  ]
    .map(([k, v]) => `<p style="margin: 0 0 4px;"><span style="color: #555;">${k}:</span> <strong>${escapeHtml(v)}</strong></p>`)
    .join("");

  const { error } = await getResend().emails.send({
    from: getFromEmail(),
    replyTo: signer.email,
    to,
    subject: `New signature to review: ${signer.name} (${letterName})`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #1E3A8A;">New signature on the ${escapeHtml(letterName)} letter</h2>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid #FFD600; margin: 16px 0;">${rows}</div>
        <p>It won't appear on the site until it's approved.</p>
        <p>
          <a href="${reviewUrl}" style="display: inline-block; background: #DC2626; color: white; padding: 10px 20px; text-decoration: none; font-weight: bold;">Review signature</a>
        </p>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">Reply to this email to reach the signer.</p>
      </div>
    `,
  });
  if (error) throw new Error(error.message);
}

export interface OrderEmail {
  email: string;
  name: string;
  phone: string;
  total: string;
  items: { name: string; qty: number }[];
}

const orderRows = (order: OrderEmail) =>
  order.items.map((i) => `<p style="margin: 0 0 4px;"><strong>${i.qty} × ${escapeHtml(i.name)}</strong></p>`).join("") +
  `<p style="margin: 8px 0 0; color: #555;">Total: <strong>${order.total}</strong></p>`;

// Receipt to the buyer plus an order alert to the campaign inbox.
export async function sendOrderEmails(order: OrderEmail, pickupNote: string) {
  const buyer = await getResend().emails.send({
    from: getFromEmail(),
    replyTo: REPLY_TO,
    to: order.email,
    subject: "Your Evict ICE card order",
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #1E3A8A;">Thanks for your order${order.name ? `, ${escapeHtml(order.name)}` : ""}!</h2>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid #FFD600; margin: 16px 0;">${orderRows(order)}</div>
        <p>${escapeHtml(pickupNote)}</p>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">Questions? Reply to this email.</p>
      </div>
    `,
  });
  if (buyer.error) throw new Error(buyer.error.message);

  const alert = await getResend().emails.send({
    from: getFromEmail(),
    replyTo: order.email,
    to: REPLY_TO,
    subject: `New card order: ${order.name || order.email} (${order.total})`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 500px;">
        <h2 style="color: #1E3A8A;">New card order for pickup</h2>
        <div style="background: #F8FAFC; padding: 16px; border-left: 4px solid #FFD600; margin: 16px 0;">
          <p style="margin: 0 0 4px;"><span style="color: #555;">Name:</span> <strong>${escapeHtml(order.name || "—")}</strong></p>
          <p style="margin: 0 0 4px;"><span style="color: #555;">Email:</span> <strong>${escapeHtml(order.email)}</strong></p>
          <p style="margin: 0 0 12px;"><span style="color: #555;">Phone:</span> <strong>${escapeHtml(order.phone || "—")}</strong></p>
          ${orderRows(order)}
        </div>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">Reply to this email to reach the buyer about pickup.</p>
      </div>
    `,
  });
  if (alert.error) throw new Error(alert.error.message);
}
