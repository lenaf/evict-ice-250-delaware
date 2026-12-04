import { NextResponse } from "next/server";
import { createCheckout, getShopProducts } from "@/lib/square";
import { MAX_QTY } from "@/lib/shop";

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

    // Only send items and variations that exist in Square; Square sets the prices.
    const products = await getShopProducts();
    const lines = items.flatMap((item) => {
      const qty = Math.min(Math.floor(Number(item?.qty)), MAX_QTY);
      const product = products.find((p) => p.id === item?.id);
      const option = product?.options.find((o) => o.id === (item?.optionId ?? ""));
      if (!product || !option || !(qty > 0)) return [];
      if (qty > option.maxQty) throw new SoldOutError(product.name, option.maxQty);
      return [{ variationId: option.id, qty }];
    });
    if (!lines.length) {
      return NextResponse.json({ error: "Pick at least one item." }, { status: 400 });
    }

    const url = await createCheckout(lines, `${new URL(request.url).origin}/shop/thanks`);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof SoldOutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("Shop checkout error:", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
