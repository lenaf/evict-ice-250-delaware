import type { CollectionConfig } from "payload";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { revalidateLetters } from "../revalidate";
import { auditChange, auditDelete } from "../audit";

// Public letters people read and sign at /letters/<slug>.
export const Letters: CollectionConfig = {
  slug: "letters" as const,
  orderable: true,
  hooks: {
    afterChange: [({ doc }) => revalidateLetters(doc?.slug), auditChange("Letter")],
    afterDelete: [({ doc }) => revalidateLetters(doc?.slug), auditDelete("Letter")],
  },
  admin: {
    useAsTitle: "name",
    group: "Coalition",
    defaultColumns: ["name", "title", "slug"],
    description: "Public letters on /letters. Drag rows to reorder them on the letters page.",
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      admin: { description: "Short name shown in the admin and on the letters page, e.g. Faith Leaders." },
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { description: "Page address: /letters/<slug>. Changing it breaks links already shared." },
    },
    { name: "title", type: "text", required: true },
    { name: "byline", type: "text", required: true, admin: { description: "Shown under the title." } },
    {
      name: "titleExamples",
      label: "Title examples",
      type: "text",
      admin: { description: "Placeholder in the sign form's Title box, e.g. Pastor, Rabbi, Imam." },
    },
    {
      name: "askHonorific",
      label: "Ask for an honorific",
      type: "checkbox",
      defaultValue: false,
      admin: { description: "Adds an Honorific box (Reverend, Doctor, Rabbi) to the sign form, shown before the signer's name." },
    },
    {
      name: "alertEmails",
      label: "Signature alert emails",
      type: "array",
      labels: { singular: "Email", plural: "Emails" },
      admin: { description: "Who gets an email to review each new website signature on this letter." },
      fields: [{ name: "email", type: "email", required: true }],
    },
    {
      name: "body",
      type: "richText",
      required: true,
      editor: lexicalEditor(),
      admin: { description: "The letter text. Use the bullet list button for bullets." },
    },
  ],
};
