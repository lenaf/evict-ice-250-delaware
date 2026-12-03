export const PICKUP_NOTE = "Cards are pickup only. We'll email you to arrange pickup in Buffalo.";
export const MAX_QTY = 20;

export interface ShopProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  options: ShopOption[];
  stock: number | null; // cards left; null when not tracked
  lowStockAt: number; // one entry with an empty label when the product has no pack sizes
  photos: ShopPhoto[]; // main photo first
}

export interface ShopOption {
  id: string;
  label: string;
  price: number; // dollars
  cards: number; // cards taken from stock per pack
  maxQty: number; // 0 when sold out
}

export interface ShopPhoto {
  src: string;
  alt: string;
}

export const productPath = (p: Pick<ShopProduct, "id" | "slug">) => `/shop/${p.slug || p.id}`;

export const formatPrice = (dollars: number) =>
  dollars.toLocaleString("en-US", { style: "currency", currency: "USD" });

// "$5.00", or "From $5.00" when pack sizes have different prices.
export const isSoldOut = (p: Pick<ShopProduct, "options">) => p.options.every((o) => o.maxQty === 0);

export const formatPriceRange = (options: ShopOption[]) => {
  const prices = options.map((o) => o.price);
  const min = Math.min(...prices);
  return min === Math.max(...prices) ? formatPrice(min) : `From ${formatPrice(min)}`;
};
