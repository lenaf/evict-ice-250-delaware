"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatPrice, MAX_QTY, productPath, type ShopProduct } from "@/lib/shop";
import { ProductPhotos } from "./ProductPhotos";
import { QtyStepper } from "./QtyStepper";
import { checkoutBtn, startCheckout } from "./startCheckout";

interface ShopCartProps {
  products: ShopProduct[];
}

export const ShopCart: React.FC<ShopCartProps> = ({ products }) => {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const setItem = (id: string, n: number) =>
    setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(MAX_QTY, n)) }));

  const total = products.reduce((sum, p) => sum + p.price * (qty[p.id] ?? 0), 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);

  const checkout = async () => {
    setLoading(true);
    setError("");
    try {
      await startCheckout(
        Object.entries(qty)
          .filter(([, n]) => n > 0)
          .map(([id, n]) => ({ id, qty: n })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setLoading(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start">
      <ul className="grid sm:grid-cols-2 gap-6">
        {products.map((p) => {
          const n = qty[p.id] ?? 0;
          return (
            <li key={p.id} className="relative border-2 border-black bg-white hover:border-[#DC2626] transition flex flex-col">
              <ProductPhotos name={p.name} photos={p.photos} />
              <div className="p-4 flex flex-col gap-2 flex-1">
                <h2 className="font-black uppercase text-xl leading-tight">
                  {/* Stretched link: the whole card opens the product page; the stepper and thumbnails sit above it. */}
                  <Link href={productPath(p)} className="after:absolute after:inset-0 hover:text-[#DC2626] transition">
                    {p.name}
                  </Link>
                </h2>
                {p.description && <p className="text-sm leading-relaxed whitespace-pre-line">{p.description}</p>}
                <div className="mt-auto pt-2 flex items-center justify-between gap-3">
                  <span className="font-black text-2xl text-[#DC2626]">{formatPrice(p.price)}</span>
                  <div className="relative z-10">
                    <QtyStepper name={p.name} value={n} onChange={(v) => setItem(p.id, v)} />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-2 border-black p-5 lg:sticky lg:top-24">
        <p className="font-black uppercase text-lg mb-1">Your order</p>
        <p className="mb-4">
          {count} {count === 1 ? "item" : "items"} · <span className="font-black">{formatPrice(total)}</span>
        </p>
        <button
          type="button"
          onClick={checkout}
          disabled={count === 0 || loading}
          className={checkoutBtn}
        >
          {loading ? "Opening checkout…" : "Checkout"}
        </button>
        {error && <p className="text-[#DC2626] font-bold text-sm mt-3">{error}</p>}
        <p className="text-xs text-black/60 mt-3">Secure payment by Stripe.</p>
      </div>
    </div>
  );
};
