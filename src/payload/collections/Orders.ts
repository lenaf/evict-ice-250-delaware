import type { CollectionConfig } from "payload";
import { auditChange, auditDelete } from "../audit";

// Paid shop orders, recorded from Stripe Checkout. Mark them picked up here.
export const Orders: CollectionConfig = {
  slug: "orders" as const,
  defaultSort: "-createdAt",
  hooks: {
    afterChange: [auditChange("Order")],
    afterDelete: [auditDelete("Order")],
  },
  admin: {
    hidden: true, // the shop runs on Square now
    useAsTitle: "name",
    group: "Shop",
    defaultColumns: ["name", "summary", "total", "status", "createdAt"],
    listSearchableFields: ["name", "email", "phone"],
    description: "Paid orders from /shop, newest first. Set the status when an order is picked up.",
  },
  access: {
    read: ({ req: { user } }) => !!user,
    create: () => false,
    update: ({ req: { user } }) => !!user,
    delete: ({ req: { user } }) => !!user,
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "name", type: "text", admin: { readOnly: true, width: "34%" } },
        { name: "email", type: "email", admin: { readOnly: true, width: "33%" } },
        { name: "phone", type: "text", admin: { readOnly: true, width: "33%" } },
      ],
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "paid",
      options: [
        { label: "Paid, waiting for pickup", value: "paid" },
        { label: "Picked up", value: "pickedUp" },
        { label: "Refunded", value: "refunded" },
      ],
    },
    { name: "summary", type: "text", admin: { readOnly: true } },
    {
      name: "items",
      type: "array",
      admin: { readOnly: true },
      fields: [
        {
          type: "row",
          fields: [
            { name: "product", type: "relationship", relationTo: "products", admin: { width: "40%" } },
            { name: "label", type: "text", admin: { width: "20%" } },
            { name: "qty", type: "number", admin: { width: "20%" } },
            { name: "cards", type: "number", admin: { description: "Cards taken from stock.", width: "20%" } },
          ],
        },
      ],
    },
    { name: "total", type: "number", admin: { readOnly: true, description: "In dollars." } },
    { name: "notes", type: "textarea", admin: { description: "Pickup time, place, anything else." } },
    {
      name: "stripeSessionId",
      type: "text",
      unique: true,
      index: true,
      admin: { readOnly: true, position: "sidebar" },
    },
  ],
};
