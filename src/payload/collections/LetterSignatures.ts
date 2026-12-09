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
  "Elected Officials",
  "Faith Leaders",
  "Nonprofit",
  "Foundations",
  "Educators",
  "Lawyers",
  "Therapists & Doctors",
  "Arts",
  "Business & Financial",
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
    defaultColumns: ["honorific", "name", "title", "organization", "letter", "status", "source", "signedAt"],
    listSearchableFields: ["name", "title", "organization", "email"],
    description:
      "People who signed a public letter. Website signatures arrive as “Pending review”; set them to Approved to list them. Use “Create New” to add someone who signed outside the website.",
  },
  access: {
    read: ({ req: { user } }) => !!user,
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    { name: "letter", type: "relationship", relationTo: "letters", required: true, index: true },
    {
      name: "honorific",
      type: "text",
      admin: { description: "Shown before the name, e.g. Reverend, Doctor, Rabbi." },
    },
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
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "approved",
      index: true,
      options: [
        { label: "Pending review", value: "pending" },
        { label: "Approved (shown on site)", value: "approved" },
        { label: "Declined", value: "declined" },
      ],
      admin: {
        position: "sidebar",
        description: "Only approved signatures are listed. Website signatures start as pending.",
      },
    },
    { name: "outreachLead", label: "Outreach lead", type: "text", admin: { position: "sidebar" } },
    // Unused: status controls what's listed. Kept until its column is dropped.
    { name: "hidden", type: "checkbox", defaultValue: false, admin: { hidden: true } },
  ],
};
