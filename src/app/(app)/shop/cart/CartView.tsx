"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice, productPath, type ShopProduct } from "@/lib/shop";
import { QtyStepper } from "../QtyStepper";
import { setCart, useCart } from "../cart";
import { checkoutBtn, startCheckout } from "../startCheckout";

interface CartViewProps {
  products: ShopProduct[];
}

export const CartView: React.FC<CartViewProps> = ({ products }) => {
  const cart = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Lines whose product or pack size is gone or sold out are dropped.
  const lines = cart.flatMap((line) => {
    const product = products.find((p) => p.id === line.id);
    const option = product?.options.find((o) => o.id === line.optionId);
    if (!product || !option || option.maxQty === 0) return [];
    return [{ line, option, product, qty: Math.min(line.qty, option.maxQty) }];
  });
  const total = lines.reduce((sum, l) => sum + l.option.price * l.qty, 0);

  const setQty = (index: number, qty: number) =>
    setCart(lines.map((l, i) => ({ ...l.line, qty: i === index ? qty : l.qty })));

  const checkout = async () => {
    setLoading(true);
    setError("");
    try {
      await startCheckout(lines.map((l) => ({ id: l.product.id, optionId: l.option.id, qty: l.qty })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setLoading(false);
    }
  };

  if (!lines.length) {
    return (
      <div>
        <p className="font-bold text-lg mb-4">Your cart is empty.</p>
        <Link href="/shop" className="inline-block bg-[#DC2626] text-white border-2 border-black px-5 py-3 uppercase font-black tracking-wider cursor-pointer hover:bg-black transition">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start">
      <ul className="flex flex-col gap-4">
        {lines.map((l, i) => (
          <li key={`${l.product.id}-${l.option.id}`} className="border-2 border-black grid grid-cols-[80px_1fr] sm:flex gap-4 p-3 items-center">
            <Link href={productPath(l.product)} className="relative w-20 h-20 shrink-0 border-2 border-black bg-[#FFD600]">
              {l.product.photos[0] && <Image src={l.product.photos[0].src} alt="" fill sizes="80px" className="object-cover" />}
            </Link>
            <div className="flex-1 min-w-0">
              <Link href={productPath(l.product)} className="font-black uppercase leading-tight hover:text-[#DC2626] transition">
                {l.product.name}
              </Link>
              {l.option.label && <p className="text-sm">{l.option.label}</p>}
              <p className="text-sm text-black/60">{formatPrice(l.option.price)} each</p>
              <button type="button" onClick={() => setQty(i, 0)} className="text-sm font-bold underline underline-offset-2 cursor-pointer hover:text-[#DC2626] transition mt-1">
                Remove
              </button>
            </div>
            <div className="col-span-2 flex items-center justify-between sm:flex-col sm:items-end gap-2">
              <QtyStepper max={l.option.maxQty} name={`${l.product.name} ${l.option.label}`} value={l.qty} onChange={(v) => setQty(i, v)} />
              <span className="font-black text-lg">{formatPrice(l.option.price * l.qty)}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-2 border-black p-5 lg:sticky lg:top-24">
        <div className="flex justify-between items-baseline mb-4">
          <span className="font-black uppercase text-lg">Total</span>
          <span className="font-black text-2xl text-[#DC2626]">{formatPrice(total)}</span>
        </div>
        <button type="button" onClick={checkout} disabled={loading} className={checkoutBtn}>
          {loading ? "Opening checkout…" : "Checkout"}
        </button>
        {error && <p className="text-[#DC2626] font-bold text-sm mt-3">{error}</p>}
        <p className="text-xs text-black/60 mt-3">Secure payment by Stripe.</p>
      </div>
    </div>
  );
};
