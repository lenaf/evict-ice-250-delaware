import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getShopProducts } from "@/lib/payload";
import { MAX_QTY, PICKUP_NOTE } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const wanted = new Map<string, number>();
    for (const item of Array.isArray(body?.items) ? body.items : []) {
      const qty = Math.floor(Number(item?.qty));
      if (typeof item?.id === "string" && qty > 0) wanted.set(item.id, Math.min(qty, MAX_QTY));
    }

    // Prices come from the CMS, never from the client.
    const products = (await getShopProducts()).filter((p) => wanted.has(p.id) && p.price > 0);
    if (!products.length) {
      return NextResponse.json({ error: "Pick at least one card." }, { status: 400 });
    }

    const site = new URL(request.url).origin;
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: products.map((p) => ({
        quantity: wanted.get(p.id),
        price_data: {
          currency: "usd",
          unit_amount: Math.round(p.price * 100),
          product_data: {
            name: p.name,
            images: p.photos.map((ph) => ph.src).filter((src) => src.startsWith("https://")).slice(0, 8),
          },
        },
      })),
      phone_number_collection: { enabled: true },
      custom_text: { submit: { message: PICKUP_NOTE } },
      success_url: `${site}/shop/thanks?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/shop?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Shop checkout error:", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
