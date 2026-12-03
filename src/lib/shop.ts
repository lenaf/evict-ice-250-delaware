export const PICKUP_NOTE = "Cards are pickup only. We'll email you to arrange pickup in Buffalo.";
export const MAX_QTY = 20;

export interface ShopProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number; // dollars
  photos: ShopPhoto[]; // main photo first
}

export interface ShopPhoto {
  src: string;
  alt: string;
}

export const productPath = (p: Pick<ShopProduct, "id" | "slug">) => `/shop/${p.slug || p.id}`;

export const formatPrice = (dollars: number) =>
  dollars.toLocaleString("en-US", { style: "currency", currency: "USD" });
