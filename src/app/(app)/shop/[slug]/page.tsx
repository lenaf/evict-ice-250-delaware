import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { getShopProducts } from "@/lib/payload";
import { formatPriceRange } from "@/lib/shop";
import { ProductPhotos } from "../ProductPhotos";
import { ProductBuy } from "./ProductBuy";
import { CartLink } from "../CartLink";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

const getProduct = async (slug: string) =>
  (await getShopProducts()).find((p) => p.slug === slug || p.id === slug) ?? null;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Shop" };
  const description = product.description || `${product.name}, ${formatPriceRange(product.options)}`;
  const image = product.photos[0]?.src;
  return {
    title: product.name,
    description,
    openGraph: { title: product.name, description, ...(image ? { images: [{ url: image }] } : {}) },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  return (
    <main className="flex-1">
      <Section variant="blue" hero>
        <div className="flex items-start justify-between gap-4 mb-4">
          <Link href="/shop" className="inline-block font-bold text-[#FFD600] underline underline-offset-2 hover:text-white transition">
            &larr; Shop
          </Link>
          <CartLink />
        </div>
        <h1 className="uppercase tracking-tight font-black text-5xl md:text-7xl leading-[0.9]">{product.name}</h1>
      </Section>
      <Section variant="white" innerClassName="grid md:grid-cols-2 gap-8 items-start">
        <ProductPhotos className="border-2 border-black" name={product.name} photos={product.photos} />
        <div className="flex flex-col gap-6">
          {product.description && <p className="text-base md:text-lg leading-relaxed whitespace-pre-line">{product.description}</p>}
          <ProductBuy product={product} />
        </div>
      </Section>
    </main>
  );
}
