// Creates a Stripe Checkout session and sends the browser there; throws a user-facing message on failure.
export const startCheckout = async (items: { id: string; optionId?: string; qty: number }[]) => {
  const res = await fetch("/api/shop/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const data = await res.json();
  if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
  window.location.href = data.url;
};

export const checkoutBtn =
  "w-full bg-[#DC2626] text-white border-2 border-black py-3 uppercase font-black tracking-wider cursor-pointer hover:bg-black transition disabled:opacity-50 disabled:cursor-not-allowed";
