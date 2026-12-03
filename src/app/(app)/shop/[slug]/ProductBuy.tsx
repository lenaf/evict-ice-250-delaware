"use client";

import React, { useState } from "react";
import { formatPrice, type ShopProduct } from "@/lib/shop";
import { QtyStepper } from "../QtyStepper";
import { checkoutBtn, startCheckout } from "../startCheckout";

interface ProductBuyProps {
  product: ShopProduct;
}

export const ProductBuy: React.FC<ProductBuyProps> = ({ product }) => {
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const buy = async () => {
    setLoading(true);
    setError("");
    try {
      await startCheckout([{ id: product.id, qty }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setLoading(false);
    }
  };

  return (
    <div className="border-2 border-black p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className="font-black text-3xl text-[#DC2626]">{formatPrice(product.price * Math.max(qty, 1))}</span>
        <QtyStepper name={product.name} value={qty} onChange={setQty} />
      </div>
      <button type="button" onClick={buy} disabled={qty === 0 || loading} className={checkoutBtn}>
        {loading ? "Opening checkout…" : "Buy now"}
      </button>
      {error && <p className="text-[#DC2626] font-bold text-sm mt-3">{error}</p>}
      <p className="text-xs text-black/60 mt-3">Secure payment by Stripe.</p>
    </div>
  );
};
