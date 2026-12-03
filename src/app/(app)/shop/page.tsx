import type { Metadata } from "next";
import { Section } from "@/components/Section";
import { getShopProducts } from "@/lib/payload";
import Image from "next/image";
import Link from "next/link";
import { formatPriceRange, isSoldOut, productPath } from "@/lib/shop";
import { CartLink } from "./CartLink";

const title = "Shop";
const description = "Holiday cards and more from the campaign to evict ICE from 250 Delaware in Buffalo.";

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
      <Section variant="blue" hero>
        {canceled === "1" && (
          <div className="border-2 border-black bg-white text-black p-3 mb-5 font-bold">
            Checkout canceled. No charge was made.
          </div>
        )}
        <div className="flex items-end justify-between gap-4">
          <h1 className="uppercase tracking-tight font-black text-6xl md:text-8xl leading-[0.9]">Shop</h1>
          <CartLink />
        </div>
      </Section>
      <Section variant="white">
        {products.length ? (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={productPath(p)} className="group h-full border-2 border-black bg-white hover:border-[#DC2626] transition flex flex-col">
                  <div className="relative aspect-square border-b-2 border-black bg-[#FFD600]">
                    {p.photos[0] && (
                      <Image src={p.photos[0].src} alt={p.photos[0].alt || p.name} fill sizes="(min-width: 1024px) 352px, (min-width: 640px) 45vw, 90vw" className="object-cover" />
                    )}
                  </div>
                  <div className="p-4 flex flex-col gap-1 flex-1">
                    <h2 className="font-black uppercase text-xl leading-tight group-hover:text-[#DC2626] transition">{p.name}</h2>
                    {p.options.length > 1 && <p className="text-sm">{p.options.map((o) => o.label).join(" · ")}</p>}
                    <span className="mt-auto pt-2 font-black text-2xl text-[#DC2626]">
                      {isSoldOut(p) ? "Sold out" : formatPriceRange(p.options)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-bold text-lg">No cards for sale right now. Check back soon.</p>
        )}
      </Section>
    </main>
  );
}
