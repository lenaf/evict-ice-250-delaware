import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { getShopProducts } from "@/lib/payload";
import { CartView } from "./CartView";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };
export const revalidate = 60;

export default async function CartPage() {
  const products = await getShopProducts();
  return (
    <main className="flex-1">
      <Section variant="blue" hero>
        <Link href="/shop" className="inline-block mb-4 font-bold text-[#FFD600] underline underline-offset-2 hover:text-white transition">
          &larr; Shop
        </Link>
        <h1 className="uppercase tracking-tight font-black text-6xl md:text-8xl leading-[0.9]">Cart</h1>
      </Section>
      <Section variant="white">
        <CartView products={products} />
      </Section>
    </main>
  );
}
