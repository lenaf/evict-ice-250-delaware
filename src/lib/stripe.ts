import Stripe from "stripe";

// Lazy so a missing key never breaks the build.
let client: Stripe | null = null;

export const getStripe = (): Stripe => {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    client = new Stripe(key);
  }
  return client;
};
