import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { getShopProducts } from "@/lib/payload";
import { PICKUP_NOTE } from "@/lib/shop";
import { ShopCart } from "./ShopCart";

const title = "Shop";
const description = "Holiday cards from the campaign to evict ICE from 250 Delaware in Buffalo.";

export const metadata: Metadata = { title, description, openGraph: { title, description } };

export const revalidate = 300;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ canceled?: string }>;
}) {
  const { canceled } = await searchParams;
  const products = await getShopProducts();

  return (
    <main className="flex-1">
      <Section variant="yellow" hero>
        {canceled === "1" && (
          <div className="border-2 border-black bg-white p-3 mb-5 font-bold">
            Checkout canceled. No charge was made.
          </div>
        )}
        <h1 className="uppercase tracking-tight font-black text-6xl md:text-8xl leading-[0.9] mb-4">
          Holiday Cards
        </h1>
        <p className="font-bold text-base md:text-lg">{PICKUP_NOTE}</p>
      </Section>
      <Section variant="white">
        {products.length ? (
          <ShopCart products={products} />
        ) : (
          <p className="font-bold text-lg">No cards for sale right now. Check back soon.</p>
        )}
      </Section>
    </main>
  );
}
