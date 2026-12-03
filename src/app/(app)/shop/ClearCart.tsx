"use client";

import { useEffect } from "react";
import { setCart } from "./cart";

// Empties the cart once an order is confirmed.
export const ClearCart = () => {
  useEffect(() => setCart([]), []);
  return null;
};
