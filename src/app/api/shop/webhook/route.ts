import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { recordOrder } from "@/lib/orders";

export const dynamic = "force-dynamic";

// Stripe calls this when a Checkout payment completes, so orders are recorded even if the buyer never reaches /shop/thanks.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });

  let event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch (err) {
    console.error("[shop] webhook signature failed:", err);
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    try {
      await recordOrder(event.data.object.id);
    } catch (err) {
      console.error("[shop] webhook recordOrder failed:", err);
      return NextResponse.json({ error: "Could not record order" }, { status: 500 }); // Stripe retries
    }
  }
  return NextResponse.json({ received: true });
}
