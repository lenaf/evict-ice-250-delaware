"use client";

import React from "react";
import Link from "next/link";
import { useCart } from "./cart";

export const CartLink: React.FC = () => {
  const count = useCart().reduce((n, l) => n + l.qty, 0);
  return (
    <Link
      href="/shop/cart"
      className="inline-flex items-center gap-2 bg-[#DC2626] text-white border-2 border-black px-4 py-2 uppercase font-black tracking-wider cursor-pointer hover:bg-black transition"
    >
      Cart
      <span className="bg-white text-black px-2 leading-6 min-w-6 text-center">{count}</span>
    </Link>
  );
};
