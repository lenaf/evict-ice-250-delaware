import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getShopProducts } from "@/lib/payload";
import { MAX_QTY, PICKUP_NOTE } from "@/lib/shop";

export const dynamic = "force-dynamic";

class SoldOutError extends Error {
  constructor(name: string, left: number) {
    super(left ? `Only ${left} left of ${name}. Lower the quantity.` : `${name} is sold out.`);
  }
}

interface CartItem {
  id: string;
  optionId?: string;
  qty: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items: CartItem[] = Array.isArray(body?.items) ? body.items : [];

    // Prices come from the CMS, never from the client.
    const products = await getShopProducts();
    const lines = items.flatMap((item) => {
      const qty = Math.min(Math.floor(Number(item?.qty)), MAX_QTY);
      const product = products.find((p) => p.id === item?.id);
      const option = product?.options.find((o) => o.id === (item?.optionId ?? ""));
      if (!product || !option || !(qty > 0)) return [];
      if (qty > option.maxQty) throw new SoldOutError(product.name, option.maxQty);
      return [{ product, option, qty }];
    });
    if (!lines.length) {
      return NextResponse.json({ error: "Pick at least one item." }, { status: 400 });
    }

    const site = new URL(request.url).origin;
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: lines.map(({ product, option, qty }) => ({
        quantity: qty,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(option.price * 100),
          product_data: {
            name: option.label ? `${product.name} (${option.label})` : product.name,
            metadata: { cards: String(option.cards), label: option.label, productId: product.id },
            images: product.photos.map((ph) => ph.src).filter((src) => src.startsWith("https://")).slice(0, 8),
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
    if (err instanceof SoldOutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("Shop checkout error:", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
