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

export const SECTORS = [
  "Faith Leaders",
  "Nonprofit",
  "Arts",
  "Business & Financial",
  "Educators",
  "Elected Officials",
  "Foundations",
  "Lawyers",
  "Therapists & Doctors",
  "Other Professionals",
] as const;

// Signatures on the public letters (/letters/<slug>), from the site's sign form
// (source "online") or added here by an admin (source "manual").
export const LetterSignatures: CollectionConfig = {
  slug: "letter-signatures" as const,
  hooks: {
    afterChange: [async ({ doc, req }) => revalidateLetters(await slugFromLetter(req.payload, doc?.letter))],
    afterDelete: [async ({ doc, req }) => revalidateLetters(await slugFromLetter(req.payload, doc?.letter))],
  },
  admin: {
    useAsTitle: "name",
    group: "Coalition",
    defaultColumns: ["name", "title", "organization", "letter", "source", "signedAt", "hidden"],
    listSearchableFields: ["name", "title", "organization", "email"],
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
    { name: "organization", type: "text", admin: { description: "Organization or congregation." } },
    { name: "email", type: "email", admin: { description: "Private. Never shown on the site." } },
    {
      name: "signedAt",
      label: "Date signed",
      type: "date",
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: "sidebar", date: { pickerAppearance: "dayOnly" } },
    },
    {
      name: "source",
      type: "select",
      required: true,
      defaultValue: "manual",
      options: [
        { label: "Manual (added in admin)", value: "manual" },
        { label: "Online (website form)", value: "online" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "sector",
      type: "select",
      options: SECTORS.map((s) => ({ label: s, value: s })),
      admin: { position: "sidebar" },
    },
    { name: "outreachLead", label: "Outreach lead", type: "text", admin: { position: "sidebar" } },
    {
      name: "hidden",
      type: "checkbox",
      label: "Hide from public list",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
  ],
};
