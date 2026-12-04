import type { CollectionConfig } from "payload";
import { revalidateShop } from "../revalidate";
import { auditChange, auditDelete } from "../audit";
import { slugify } from "@/lib/slug";

// Items for sale on /shop. Drag rows to set the display order.
export const Products: CollectionConfig = {
  slug: "products" as const,
  orderable: true,
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.name) data.slug = slugify(data.name);
        if (data?.slug === "cart" || data?.slug === "thanks") data.slug = `${data.slug}-item`; // reserved /shop paths
        return data;
      },
    ],
    afterChange: [({ doc }) => revalidateShop(doc.slug), auditChange("Product")],
    afterDelete: [({ doc }) => revalidateShop(doc.slug), auditDelete("Product")],
  },
  admin: {
    hidden: true, // the shop runs on Square now
    useAsTitle: "name",
    group: "Shop",
    defaultColumns: ["name", "options", "stock", "image", "active"],
    description: "Items for sale on /shop. Only active products show. Drag rows to reorder.",
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => !!user,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      unique: true,
      index: true,
      admin: { description: "Page URL: /shop/<slug>. Filled from the name if left blank.", position: "sidebar" },
    },
    { name: "description", type: "textarea" },
    {
      type: "row",
      fields: [
        {
          name: "price",
          type: "number",
          min: 1,
          validate: (value: number | null | undefined, { siblingData }: { siblingData: { options?: unknown[] } }) =>
            value || siblingData?.options?.length ? true : "Add a price or pack sizes.",
          admin: {
            condition: (data) => !data?.options?.length,
            description: "In dollars, e.g. 5 or 12.50. Hidden once pack sizes are added.",
            step: 0.01,
            width: "50%",
          },
        },
        {
          name: "active",
          type: "checkbox",
          defaultValue: true,
          admin: { description: "Show on /shop.", width: "50%" },
        },
      ],
    },
    {
      name: "options",
      type: "array",
      label: "Pack sizes",
      labels: { singular: "Pack size", plural: "Pack sizes" },
      admin: { description: "Optional. Buyers pick one, e.g. Single $5, 5-Pack $20. Drag to reorder." },
      fields: [
        {
          type: "row",
          fields: [
            { name: "label", type: "text", required: true, admin: { width: "40%" } },
            { name: "price", type: "number", required: true, min: 1, admin: { description: "In dollars.", step: 0.01, width: "30%" } },
            {
              name: "cards",
              type: "number",
              required: true,
              defaultValue: 1,
              min: 1,
              admin: { description: "Cards in this pack, taken from stock.", width: "30%" },
            },
          ],
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "stock",
          type: "number",
          min: 0,
          label: "Cards in stock",
          admin: { description: "Goes down with each paid order. Leave blank to not track.", width: "50%" },
        },
        {
          name: "lowStockAt",
          type: "number",
          min: 0,
          defaultValue: 10,
          label: "Low stock warning at",
          admin: { description: "Order emails flag it when stock is at or below this.", width: "50%" },
        },
      ],
    },
    { name: "image", type: "upload", relationTo: "media", label: "Main photo" },
    {
      name: "morePhotos",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: "More photos",
      admin: { description: "Shown as thumbnails under the main photo. Drag to reorder." },
    },
  ],
};
