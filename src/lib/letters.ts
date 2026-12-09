import { getPayload } from "@/lib/payload";
import type { Letter } from "@/payload-types";

export interface PublicSigner {
  honorific?: string | null;
  id: number;
  name: string;
  title?: string | null;
  organization?: string | null;
}

// All letters in their admin drag order. Empty on any failure.
export async function getLetters(): Promise<Letter[]> {
  try {
    const payload = await getPayload();
    const result = await payload.find({ collection: "letters", sort: "_order", limit: 0, pagination: false });
    return result.docs;
  } catch (err) {
    console.error("[letters] getLetters failed:", err);
    return [];
  }
}

export async function getLetterBySlug(slug: string): Promise<Letter | null> {
  try {
    const payload = await getPayload();
    const result = await payload.find({ collection: "letters", where: { slug: { equals: slug } }, limit: 1 });
    return result.docs[0] ?? null;
  } catch (err) {
    console.error(`[letters] getLetterBySlug("${slug}") failed:`, err);
    return null;
  }
}

// Visible signers for a letter.
export async function getSignersFromLetter(letterId: number): Promise<PublicSigner[]> {
  try {
    const payload = await getPayload();
    const result = await payload.find({
      collection: "letter-signatures",
      where: { and: [{ letter: { equals: letterId } }, { status: { equals: "approved" } }] },
      select: { honorific: true, name: true, title: true, organization: true },
      sort: "signedAt",
      limit: 0,
      pagination: false,
      overrideAccess: true,
    });
    return result.docs as PublicSigner[];
  } catch (err) {
    console.error(`[letters] getSignersFromLetter(${letterId}) failed:`, err);
    return [];
  }
}
