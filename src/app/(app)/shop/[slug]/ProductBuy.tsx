"use client";

import React, { useState } from "react";
import { formatPrice, isSoldOut, type ShopProduct } from "@/lib/shop";
import { QtyStepper } from "../QtyStepper";
import Link from "next/link";
import { addToCart } from "../cart";
import { checkoutBtn } from "../startCheckout";

interface ProductBuyProps {
  product: ShopProduct;
}

export const ProductBuy: React.FC<ProductBuyProps> = ({ product }) => {
  const soldOut = isSoldOut(product);
  const [optionId, setOptionId] = useState((product.options.find((o) => o.maxQty > 0) ?? product.options[0]).id);
  const [qty, setQty] = useState(soldOut ? 0 : 1);
  const [added, setAdded] = useState(false);
  const option = product.options.find((o) => o.id === optionId) ?? product.options[0];

  const add = () => {
    addToCart({ id: product.id, optionId: option.id, qty });
    setAdded(true);
  };

  return (
    <div className="border-2 border-black p-5">
      {product.options.length > 1 && (
        <fieldset className="mb-5">
          <legend className="font-black uppercase text-sm tracking-wider mb-2">Pack size</legend>
          <div className="flex flex-wrap gap-2">
            {product.options.map((o) => (
              <label
                key={o.id}
                className={`border-2 px-4 py-2 font-bold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#DC2626] ${
                  o.maxQty === 0
                    ? "border-black/30 text-black/40 line-through cursor-not-allowed"
                    : o.id === option.id
                      ? "border-[#DC2626] bg-[#DC2626] text-white cursor-pointer"
                      : "border-black hover:border-[#DC2626] cursor-pointer"
                }`}
              >
                <input
                  type="radio"
                  name="pack"
                  value={o.id}
                  checked={o.id === option.id}
                  disabled={o.maxQty === 0}
                  onChange={() => {
                    setOptionId(o.id);
                    setAdded(false);
                    setQty((q) => Math.min(Math.max(q, 1), o.maxQty));
                  }}
                  className="sr-only"
                />
                {o.label} · {formatPrice(o.price)}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className="font-black text-3xl text-[#DC2626]">{formatPrice(option.price * Math.max(qty, 1))}</span>
        <QtyStepper max={option.maxQty} name={product.name} value={qty} onChange={setQty} />
      </div>
      <button type="button" onClick={add} disabled={soldOut || qty === 0} className={checkoutBtn}>
        {soldOut ? "Sold out" : "Add to cart"}
      </button>
      {added && (
        <p className="font-bold text-sm mt-3" role="status">
          Added to cart.{" "}
          <Link href="/shop/cart" className="text-[#DC2626] underline underline-offset-2 hover:text-black transition">
            View cart &rarr;
          </Link>
        </p>
      )}
      <p className="text-xs text-black/60 mt-3">Secure payment by Stripe.</p>
    </div>
  );
};
