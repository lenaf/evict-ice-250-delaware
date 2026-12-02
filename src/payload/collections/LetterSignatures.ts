import type { CollectionConfig, Payload } from "payload";
import { revalidateLetters } from "../revalidate";

// The signature's letter (id or populated doc) → that letter's slug.
const slugFromLetter = async (payload: Payload, letter: unknown): Promise<string | null> => {
  if (letter && typeof letter === "object" && "slug" in letter) return String(letter.slug);
  if (typeof letter !== "number" && typeof letter !== "string") return null;
  try {
    const doc = await payload.findByID({ collection: "letters", id: letter, depth: 0, overrideAccess: true });
    return doc.slug;
  } catch {
    return null;
  }
};

// Signatures on the public letters (/letters/<slug>), from the site's sign form
// or added here by an admin.
export const LetterSignatures: CollectionConfig = {
  slug: "letter-signatures" as const,
  hooks: {
    afterChange: [async ({ doc, req }) => revalidateLetters(await slugFromLetter(req.payload, doc?.letter))],
    afterDelete: [async ({ doc, req }) => revalidateLetters(await slugFromLetter(req.payload, doc?.letter))],
  },
  admin: {
    useAsTitle: "name",
    group: "Coalition",
    defaultColumns: ["name", "title", "letter", "hidden", "createdAt"],
    listSearchableFields: ["name", "title"],
    description:
      "People who signed a public letter. Use “Create New” to add someone who signed outside the website. Check “Hide from public list” to remove a signature from the site.",
  },
  access: {
    read: ({ req: { user } }) => !!user,
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    { name: "letter", type: "relationship", relationTo: "letters", required: true, index: true },
    { name: "name", type: "text", required: true },
    { name: "title", type: "text", admin: { description: "e.g. Pastor, Executive Director." } },
    {
      name: "hidden",
      type: "checkbox",
      label: "Hide from public list",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
  ],
};
