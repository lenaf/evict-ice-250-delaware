"use client";

import { useSyncExternalStore } from "react";
import { MAX_QTY } from "@/lib/shop";

export interface CartLine {
  id: string;
  optionId: string;
  qty: number;
}

const KEY = "shop-cart";
const EVENT = "shop-cart-change";
const EMPTY: CartLine[] = [];

let cachedRaw: string | null = null;
let cached: CartLine[] = EMPTY;

const readRaw = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const getCart = (): CartLine[] => {
  const raw = readRaw();
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cached = Array.isArray(parsed) ? parsed.filter((l) => typeof l?.id === "string" && l.qty > 0) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
};

export const setCart = (lines: CartLine[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines.filter((l) => l.qty > 0)));
  } catch {
    /* storage blocked: cart stays as is */
  }
  window.dispatchEvent(new Event(EVENT));
};

export const addToCart = (line: CartLine) => {
  const lines = getCart();
  const existing = lines.find((l) => l.id === line.id && l.optionId === line.optionId);
  setCart(
    existing
      ? lines.map((l) => (l === existing ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l))
      : [...lines, line],
  );
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const useCart = () => useSyncExternalStore(subscribe, getCart, () => EMPTY);
