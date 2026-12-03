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
  adminUrl: string;
  email: string;
  image: string;
  items: { name: string; qty: number; total: string }[];
  name: string;
  orderNumber: string;
  phone: string;
  stock: { name: string; left: number; low: boolean }[];
  total: string;
}

const orderTable = (order: OrderEmail) => `
  <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
    ${order.items
      .map(
        (i) => `<tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #ddd;"><strong>${i.qty} × ${escapeHtml(i.name)}</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #ddd; text-align: right;">${i.total}</td>
        </tr>`,
      )
      .join("")}
    <tr>
      <td style="padding: 8px 0; font-weight: 900;">Total</td>
      <td style="padding: 8px 0; text-align: right; font-weight: 900;">${order.total}</td>
    </tr>
  </table>`;

export const buyerOrderHtml = (order: OrderEmail, pickupNote: string) => `
      <div style="font-family: system-ui, sans-serif; max-width: 520px; border: 2px solid #000; background: #fff;">
        <div style="background: #1E3A8A; color: #fff; padding: 20px 24px;">
          <p style="margin: 0; font-size: 12px; font-weight: 900; letter-spacing: 2px; color: #FFD600;">EVICT ICE 250 DELAWARE</p>
          <h1 style="margin: 6px 0 0; font-size: 26px; font-weight: 900; text-transform: uppercase;">Thanks${order.name ? `, ${escapeHtml(order.name.split(" ")[0])}` : ""}!</h1>
        </div>
        <div style="padding: 20px 24px;">
          ${order.image ? `<img src="${order.image}" alt="" width="160" style="display: block; border: 2px solid #000; margin-bottom: 8px;" />` : ""}
          <p style="margin: 0; color: #555;">Order #${order.orderNumber}</p>
          ${orderTable(order)}
          <div style="background: #FFD600; border: 2px solid #000; padding: 12px 16px;">
            <p style="margin: 0; font-weight: 900; text-transform: uppercase; font-size: 13px;">Pickup</p>
            <p style="margin: 4px 0 0;">${escapeHtml(pickupNote)}</p>
          </div>
          <p style="margin: 20px 0 0;">Questions? Reply to this email and it goes straight to the campaign.</p>
          <p style="margin: 12px 0 0; font-size: 13px; color: #888;">Stripe sends a separate payment receipt.</p>
        </div>
      </div>
    `;

export const alertOrderHtml = (order: OrderEmail) => {
  const stockRows = order.stock
    .map(
      (st) =>
        `<p style="margin: 0 0 4px;">${escapeHtml(st.name)}: <strong style="color: ${st.low ? "#DC2626" : "#000"};">${st.left} cards left${st.low ? " (low stock)" : ""}</strong></p>`,
    )
    .join("");
  const anyLow = order.stock.some((st) => st.low);
  return `
      <div style="font-family: system-ui, sans-serif; max-width: 520px;">
        <h2 style="color: #1E3A8A;">New order #${order.orderNumber} for pickup</h2>
        <p style="margin: 0 0 4px;"><span style="color: #555;">Name:</span> <strong>${escapeHtml(order.name || "—")}</strong></p>
        <p style="margin: 0 0 4px;"><span style="color: #555;">Email:</span> <strong>${escapeHtml(order.email)}</strong></p>
        <p style="margin: 0 0 4px;"><span style="color: #555;">Phone:</span> <strong>${escapeHtml(order.phone || "—")}</strong></p>
        ${orderTable(order)}
        ${stockRows ? `<div style="background: #F8FAFC; padding: 12px 16px; border-left: 4px solid ${anyLow ? "#DC2626" : "#FFD600"}; margin: 16px 0;">${stockRows}</div>` : ""}
        <p>
          <a href="${order.adminUrl}" style="display: inline-block; background: #DC2626; color: white; padding: 10px 20px; text-decoration: none; font-weight: bold;">Open order</a>
        </p>
        <p style="font-size: 13px; color: #888; margin-top: 24px;">Reply to this email to reach the buyer about pickup.</p>
      </div>
    `;
};

// Order confirmation to the buyer plus an order alert to the campaign inbox.
export async function sendOrderEmails(order: OrderEmail, pickupNote: string) {
  const buyer = await getResend().emails.send({
    from: getFromEmail(),
    replyTo: REPLY_TO,
    to: order.email,
    subject: `Order #${order.orderNumber} confirmed: Evict ICE holiday cards`,
    html: buyerOrderHtml(order, pickupNote),
  });
  if (buyer.error) throw new Error(buyer.error.message);

  const anyLow = order.stock.some((st) => st.low);

  const alert = await getResend().emails.send({
    from: getFromEmail(),
    replyTo: order.email,
    to: REPLY_TO,
    subject: `${anyLow ? "Low stock: " : ""}Order #${order.orderNumber} from ${order.name || order.email} (${order.total})`,
    html: alertOrderHtml(order),
  });
  if (alert.error) throw new Error(alert.error.message);
}
