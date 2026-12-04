import { MAX_QTY, PICKUP_NOTE, type ShopProduct } from "@/lib/shop";

const API = "https://connect.squareup.com/v2";

/* eslint-disable @typescript-eslint/no-explicit-any */
const square = async (path: string, init: { method?: string; body?: unknown } = {}): Promise<any> => {
  const res = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      "Square-Version": "2025-01-23",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Square ${path} ${res.status}: ${JSON.stringify(data.errors ?? data)}`);
  return data;
};

let locationId: string | undefined;
const getLocationId = async (): Promise<string> => {
  locationId ??= process.env.SQUARE_LOCATION_ID || (await square("/locations")).locations.find((l: any) => l.status === "ACTIVE").id;
  return locationId!;
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const isTracked = (v: any, loc: string) =>
  v.item_variation_data.location_overrides?.find((o: any) => o.location_id === loc)?.track_inventory ??
  v.item_variation_data.track_inventory ??
  false;

// Items in the Square item library sold at our location; [] on any failure.
export const getShopProducts = async (): Promise<ShopProduct[]> => {
  try {
    const loc = await getLocationId();
    const { objects = [], related_objects = [] } = await square("/catalog/search", {
      method: "POST",
      body: { object_types: ["ITEM"], include_related_objects: true },
    });
    const images = new Map<string, string>(
      related_objects.filter((o: any) => o.type === "IMAGE").map((o: any) => [o.id, o.image_data.url]),
    );
    const atLoc = (o: any) =>
      !o.is_deleted && !o.absent_at_location_ids?.includes(loc) && (o.present_at_all_locations || o.present_at_location_ids?.includes(loc));
    const items = objects.filter((o: any) => atLoc(o) && !o.item_data.is_archived);

    const tracked = items.flatMap((i: any) => i.item_data.variations.filter((v: any) => isTracked(v, loc)).map((v: any) => v.id));
    const counts = new Map<string, number>();
    if (tracked.length) {
      const { counts: c = [] } = await square("/inventory/counts/batch-retrieve", {
        method: "POST",
        body: { catalog_object_ids: tracked, location_ids: [loc], states: ["IN_STOCK"] },
      });
      for (const x of c) counts.set(x.catalog_object_id, Math.max(0, Math.floor(Number(x.quantity))));
    }

    const used = new Set<string>();
    return items
      .map((i: any): ShopProduct => {
        const name: string = i.item_data.name;
        let slug = slugify(name) || i.id;
        if (slug === "cart" || slug === "thanks" || used.has(slug)) slug = `${slug}-${i.id.slice(0, 6).toLowerCase()}`;
        used.add(slug);
        return {
          id: i.id,
          slug,
          name,
          description: i.item_data.description_plaintext ?? "",
          options: i.item_data.variations
            .filter((v: any) => atLoc(v) && v.item_variation_data.price_money?.amount > 0)
            .map((v: any) => ({
              id: v.id,
              label: i.item_data.variations.length > 1 ? v.item_variation_data.name : "",
              price: v.item_variation_data.price_money.amount / 100,
              maxQty: isTracked(v, loc) ? Math.min(MAX_QTY, counts.get(v.id) ?? 0) : MAX_QTY,
            })),
          photos: (i.item_data.image_ids ?? []).flatMap((id: string) => (images.has(id) ? [{ src: images.get(id)!, alt: name }] : [])),
        };
      })
      .filter((p: ShopProduct) => p.options.length);
  } catch (err) {
    console.error("[shop] getShopProducts() failed:", err);
    return [];
  }
};

// Creates a Square payment link for these variations as a pickup order and returns its URL.
export const createCheckout = async (lines: { variationId: string; qty: number }[], redirectUrl: string) => {
  const location_id = await getLocationId();
  const { payment_link } = await square("/online-checkout/payment-links", {
    method: "POST",
    body: {
      idempotency_key: crypto.randomUUID(),
      order: {
        location_id,
        line_items: lines.map((l) => ({ catalog_object_id: l.variationId, quantity: String(l.qty) })),
        fulfillments: [{ type: "PICKUP", state: "PROPOSED", pickup_details: { schedule_type: "ASAP", note: PICKUP_NOTE } }],
      },
      checkout_options: { redirect_url: redirectUrl, ask_for_shipping_address: false, allow_tipping: false },
    },
  });
  return payment_link.url as string;
};

export interface PaidOrder {
  email: string;
  items: { name: string; qty: number }[];
}

// The order behind a finished checkout, or null when it isn't paid.
export const getPaidOrder = async (orderId: string): Promise<PaidOrder | null> => {
  try {
    const { order } = await square(`/orders/${encodeURIComponent(orderId)}`);
    const paid = order.tenders?.length && Number(order.net_amount_due_money?.amount ?? 0) === 0;
    if (!paid) return null;
    return {
      email: order.fulfillments?.[0]?.pickup_details?.recipient?.email_address ?? "",
      items: (order.line_items ?? []).map((li: any) => ({
        name: li.variation_name && li.variation_name !== "Regular" ? `${li.name} (${li.variation_name})` : li.name,
        qty: Number(li.quantity),
      })),
    };
  } catch (err) {
    console.error("[shop] getPaidOrder() failed:", err);
    return null;
  }
};
