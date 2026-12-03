"use client";

import React, { useState } from "react";
import Image from "next/image";
import { formatPrice, MAX_QTY, type ShopProduct } from "@/lib/shop";

interface ShopCartProps {
  products: ShopProduct[];
}

const stepBtn =
  "w-10 h-10 border-2 border-black font-black text-xl cursor-pointer hover:bg-black hover:text-white transition disabled:opacity-30 disabled:cursor-not-allowed";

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
      const items = Object.entries(qty)
        .filter(([, n]) => n > 0)
        .map(([id, n]) => ({ id, qty: n }));
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
      window.location.href = data.url;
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
            <li key={p.id} className="border-2 border-black bg-white hover:border-[#DC2626] transition flex flex-col">
              <div className="relative aspect-[4/3] border-b-2 border-black bg-[#FFD600]">
                {p.image && (
                  <Image src={p.image} alt={p.imageAlt || p.name} fill sizes="(min-width: 640px) 384px, 90vw" className="object-cover" />
                )}
              </div>
              <div className="p-4 flex flex-col gap-2 flex-1">
                <h2 className="font-black uppercase text-xl leading-tight">{p.name}</h2>
                {p.description && <p className="text-sm leading-relaxed whitespace-pre-line">{p.description}</p>}
                <div className="mt-auto pt-2 flex items-center justify-between gap-3">
                  <span className="font-black text-2xl text-[#DC2626]">{formatPrice(p.price)}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label={`Remove one ${p.name}`} className={stepBtn} disabled={n === 0} onClick={() => setItem(p.id, n - 1)}>
                      −
                    </button>
                    <span className="w-8 text-center font-black text-lg" aria-live="polite">{n}</span>
                    <button type="button" aria-label={`Add one ${p.name}`} className={stepBtn} disabled={n >= MAX_QTY} onClick={() => setItem(p.id, n + 1)}>
                      +
                    </button>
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
          {count} {count === 1 ? "card" : "cards"} · <span className="font-black">{formatPrice(total)}</span>
        </p>
        <button
          type="button"
          onClick={checkout}
          disabled={count === 0 || loading}
          className="w-full bg-[#DC2626] text-white border-2 border-black py-3 uppercase font-black tracking-wider cursor-pointer hover:bg-black transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Opening checkout…" : "Checkout"}
        </button>
        {error && <p className="text-[#DC2626] font-bold text-sm mt-3">{error}</p>}
        <p className="text-xs text-black/60 mt-3">Secure payment by Stripe. Pickup only.</p>
      </div>
    </div>
  );
};
