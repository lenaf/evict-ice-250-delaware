import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { getPaidOrder } from "@/lib/square";
import { PICKUP_NOTE } from "@/lib/shop";
import { ClearCart } from "../ClearCart";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ShopThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  const order = orderId ? await getPaidOrder(orderId) : null;

  return (
    <main className="flex-1">
      <Section variant="blue" hero>
        <h1 className="uppercase tracking-tight font-black text-5xl md:text-7xl leading-[0.9] mb-4">
          {order ? "Thank you!" : "Order not found"}
        </h1>
        {order ? (
          <>
            <ClearCart />
            <ul className="font-bold text-lg mb-3">
              {order.items.map((i) => (
                <li key={i.name}>
                  {i.qty} × {i.name}
                </li>
              ))}
            </ul>
            <p className="font-bold">
              {PICKUP_NOTE} {order.email ? `A receipt is on its way to ${order.email}.` : "Square will email your receipt."}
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
