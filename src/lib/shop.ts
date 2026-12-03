export const PICKUP_NOTE = "Cards are pickup only. We'll email you to arrange pickup in Buffalo.";
export const MAX_QTY = 20;

export interface ShopProduct {
  id: string;
  name: string;
  description: string;
  price: number; // dollars
  image: string;
  imageAlt: string;
}

export const formatPrice = (dollars: number) =>
  dollars.toLocaleString("en-US", { style: "currency", currency: "USD" });
