"use client";

import React, { useState } from "react";
import { formatPrice, isSoldOut, type ShopProduct } from "@/lib/shop";
import { QtyStepper } from "../QtyStepper";
import { checkoutBtn, startCheckout } from "../startCheckout";

interface ProductBuyProps {
  product: ShopProduct;
}

export const ProductBuy: React.FC<ProductBuyProps> = ({ product }) => {
  const soldOut = isSoldOut(product);
  const [optionId, setOptionId] = useState((product.options.find((o) => o.maxQty > 0) ?? product.options[0]).id);
  const [qty, setQty] = useState(soldOut ? 0 : 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const option = product.options.find((o) => o.id === optionId) ?? product.options[0];

  const buy = async () => {
    setLoading(true);
    setError("");
    try {
      await startCheckout([{ id: product.id, optionId: option.id, qty }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setLoading(false);
    }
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
      <button type="button" onClick={buy} disabled={soldOut || qty === 0 || loading} className={checkoutBtn}>
        {soldOut ? "Sold out" : loading ? "Opening checkout…" : "Buy now"}
      </button>
      {error && <p className="text-[#DC2626] font-bold text-sm mt-3">{error}</p>}
      <p className="text-xs text-black/60 mt-3">Secure payment by Stripe.</p>
    </div>
  );
};
