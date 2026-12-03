import type Stripe from "stripe";
import { getPayload } from "@/lib/payload";
import { getStripe } from "@/lib/stripe";
import { sendOrderEmails } from "@/lib/email";
import { getSiteUrl } from "@/lib/calendar";
import { formatPrice, PICKUP_NOTE } from "@/lib/shop";

export interface RecordedOrder {
  email: string;
  items: { name: string; qty: number }[];
}

interface LineMeta {
  cards: number;
  label: string;
  name: string;
  productId: number | null;
  qty: number;
  total: string;
}

const getLineMeta = (li: Stripe.LineItem): LineMeta => {
  const product = li.price?.product;
  const meta = product && typeof product === "object" && !("deleted" in product && product.deleted) ? (product as Stripe.Product).metadata : {};
  const qty = li.quantity ?? 1;
  return {
    cards: (Number(meta.cards) || 1) * qty,
    label: meta.label ?? "",
    name: li.description ?? "",
    productId: Number(meta.productId) || null,
    qty,
    total: formatPrice(li.amount_total / 100),
  };
};

const isUniqueViolation = (err: unknown) => /unique|duplicate/i.test(String((err as Error)?.message ?? err));

// Saves a paid Checkout session as an Order, takes its cards out of stock and sends the order
// emails. Safe to call more than once (webhook + thank-you page): only the first call does anything.
export const recordOrder = async (sessionId: string, { sendEmails = true } = {}): Promise<RecordedOrder | null> => {
  const payload = await getPayload();
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") return null;
  const lines = (await stripe.checkout.sessions.listLineItems(sessionId, { expand: ["data.price.product"], limit: 100 })).data.map(getLineMeta);
  const result = { email: session.customer_details?.email ?? "", items: lines.map((l) => ({ name: l.name, qty: l.qty })) };

  const existing = await payload.find({ collection: "orders", where: { stripeSessionId: { equals: sessionId } }, limit: 1 });
  if (existing.docs.length) return result;

  let order;
  try {
    order = await payload.create({
      collection: "orders",
      data: {
        email: result.email,
        items: lines.map((l) => ({ cards: l.cards, label: l.label, product: l.productId, qty: l.qty })),
        name: session.customer_details?.name ?? "",
        phone: session.customer_details?.phone ?? "",
        status: "paid",
        stripeSessionId: sessionId,
        summary: lines.map((l) => `${l.qty} × ${l.label || l.name}`).join(", "),
        total: (session.amount_total ?? 0) / 100,
      },
    });
  } catch (err) {
    if (isUniqueViolation(err)) return result; // another call recorded it first
    throw err;
  }

  // Take the sold cards out of stock, per product.
  const used = new Map<number, number>();
  for (const l of lines) if (l.productId) used.set(l.productId, (used.get(l.productId) ?? 0) + l.cards);
  const stock: { name: string; left: number; low: boolean }[] = [];
  let image = "";
  for (const [id, cards] of used) {
    const product = await payload.findByID({ collection: "products", id, depth: 1 });
    const photo = product.image as { url?: string } | null | undefined;
    if (!image && photo && typeof photo === "object" && photo.url?.startsWith("https://")) image = photo.url;
    if (typeof product.stock !== "number") continue;
    const left = Math.max(0, product.stock - cards);
    await payload.update({ collection: "products", id, data: { stock: left } });
    stock.push({ name: product.name, left, low: left <= (product.lowStockAt ?? 10) });
  }

  if (sendEmails && result.email) {
    await sendOrderEmails(
      {
        adminUrl: `${getSiteUrl()}/admin/collections/orders/${order.id}`,
        email: result.email,
        image,
        items: lines.map((l) => ({ name: l.name, qty: l.qty, total: l.total })),
        name: session.customer_details?.name ?? "",
        orderNumber: String(order.id),
        phone: session.customer_details?.phone ?? "",
        stock,
        total: formatPrice((session.amount_total ?? 0) / 100),
      },
      PICKUP_NOTE,
    );
  }
  return result;
};
