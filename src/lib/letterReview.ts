import { createHmac, timingSafeEqual } from "node:crypto";

// Signs a signature id so its review link can't be guessed for other ids.
export const getReviewTokenFromId = (id: number | string): string =>
  createHmac("sha256", process.env.PAYLOAD_SECRET || "").update(`letter-signature:${id}`).digest("hex").slice(0, 32);

export const isValidReviewToken = (id: number | string, token: string): boolean => {
  const expected = Buffer.from(getReviewTokenFromId(id));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
};
