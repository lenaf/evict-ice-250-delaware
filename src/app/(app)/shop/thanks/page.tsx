import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { getStripe } from "@/lib/stripe";
import { sendOrderEmails } from "@/lib/email";
import { formatPrice, PICKUP_NOTE } from "@/lib/shop";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

// Confirms the Stripe session and sends the receipt + order alert once
// (flagged in the session's metadata so a reload doesn't resend).
const confirmOrder = async (sessionId: string) => {
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return null;
    const items = (await stripe.checkout.sessions.listLineItems(sessionId)).data.map((li) => ({
      name: li.description ?? "",
      qty: li.quantity ?? 1,
    }));
    const email = session.customer_details?.email ?? "";
    if (email && session.metadata?.emailed !== "1") {
      await stripe.checkout.sessions.update(sessionId, { metadata: { emailed: "1" } });
      await sendOrderEmails(
        {
          email,
          items,
          name: session.customer_details?.name ?? "",
          phone: session.customer_details?.phone ?? "",
          total: formatPrice((session.amount_total ?? 0) / 100),
        },
        PICKUP_NOTE,
      );
    }
    return { email, items };
  } catch (err) {
    console.error("[shop] confirmOrder failed:", err);
    return null;
  }
};

export default async function ShopThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const order = session_id ? await confirmOrder(session_id) : null;

  return (
    <main className="flex-1">
      <Section variant="yellow" hero>
        <h1 className="uppercase tracking-tight font-black text-5xl md:text-7xl leading-[0.9] mb-4">
          {order ? "Thank you!" : "Order not found"}
        </h1>
        {order ? (
          <>
            <ul className="font-bold text-lg mb-3">
              {order.items.map((i) => (
                <li key={i.name}>
                  {i.qty} × {i.name}
                </li>
              ))}
            </ul>
            <p className="font-bold">
              {PICKUP_NOTE} A receipt is on its way to {order.email}.
            </p>
          </>
        ) : (
          <p className="font-bold">
            We couldn&apos;t confirm this order. If you were charged, email evictice250delaware@proton.me.
          </p>
        )}
        <Link
          href="/shop"
          className="inline-block mt-6 bg-[#DC2626] text-white border-2 border-black px-5 py-3 uppercase font-black tracking-wider cursor-pointer hover:bg-black transition"
        >
          Back to shop
        </Link>
      </Section>
    </main>
  );
}
