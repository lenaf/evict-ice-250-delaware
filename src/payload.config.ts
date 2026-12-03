import { buildConfig, type Field } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import {
  lexicalEditor,
  LinkFeature,
  TextStateFeature,
  BlocksFeature,
} from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

import { Users } from "./payload/collections/Users";
import { Media } from "./payload/collections/Media";
import { Pages } from "./payload/collections/Pages";
import { People } from "./payload/collections/People";
import { Entities } from "./payload/collections/Entities";
import { Relationships } from "./payload/collections/Relationships";
import { Sponsors } from "./payload/collections/Sponsors";
import { Press } from "./payload/collections/Press";
import { PressReleases } from "./payload/collections/PressReleases";
import { GroundPhotos } from "./payload/collections/GroundPhotos";
import { Statements } from "./payload/collections/Statements";
import { AuditLog } from "./payload/collections/AuditLog";
import { Letters } from "./payload/collections/Letters";
import { LetterSignatures } from "./payload/collections/LetterSignatures";
import { Products } from "./payload/collections/Products";
import { Orders } from "./payload/collections/Orders";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Origins allowed to send the Payload auth cookie (cors + csrf). Writes POST an
// Origin header that must match one of these, or Payload drops the cookie and
// the request is treated as anonymous. Include both apex + www and the Vercel
// deploy URL so a single mismatched env var can't silently break admin writes.
// In development, accept localhost on any common port so CMS writes aren't
// blocked by CSRF when Next picks a different port (e.g. 3001 when 3000 is
// taken). Production stays restricted to the real site origins.
const devOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : Array.from({ length: 11 }, (_, i) => `http://localhost:${3000 + i}`);

// Vercel preview deploys serve the admin from their own *.vercel.app hosts.
const isPreview = process.env.VERCEL_ENV === "preview";

const allowList = [
  ...devOrigins,
  "https://www.evictice250delaware.com",
  "https://evictice250delaware.com",
  process.env.NEXT_PUBLIC_SITE_URL || "",
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "",
  ...(isPreview ? [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].map((h) => (h ? `https://${h}` : "")) : []),
].filter(Boolean);

// Persist Media uploads in Supabase Storage (S3-compatible) when configured;
// falls back to local disk in dev if the S3 env vars aren't set.
const storagePlugins = process.env.S3_BUCKET
  ? [
      s3Storage({
        collections: {
          media: {
            generateFileURL: ({ filename }: { filename: string }) =>
              `${process.env.S3_PUBLIC_URL}/${filename}`,
          },
          "press-releases": {
            prefix: "press-releases",
            generateFileURL: ({ filename, prefix }: { filename: string; prefix?: string }) =>
              `${process.env.S3_PUBLIC_URL}/${prefix}/${filename}`,
          },
        },
        bucket: process.env.S3_BUCKET,
        config: {
          endpoint: process.env.S3_ENDPOINT,
          region: process.env.S3_REGION || "us-east-1",
          forcePathStyle: true, // required by Supabase Storage's S3 API
          credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
          },
        },
      }),
    ]
  : [];

// Shared by richButton/richImage: whether the embed sits full-width in the
// text flow, or floats as a side column with text wrapping around it.
const layoutFields: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "layout",
        type: "select",
        defaultValue: "inline",
        options: [
          { label: "Inline (full width)", value: "inline" },
          { label: "Side column (text wraps around it)", value: "column" },
        ],
        admin: { width: "50%" },
      },
      {
        name: "columnWidth",
        type: "select",
        defaultValue: "33%",
        options: [
          { label: "25%", value: "25%" },
          { label: "33%", value: "33%" },
          { label: "50%", value: "50%" },
          { label: "66%", value: "66%" },
        ],
        admin: {
          width: "50%",
          condition: (_, siblingData) => siblingData?.layout === "column",
        },
      },
    ],
  },
];

export default buildConfig({
  // Payload CMS lives at /admin (its default); the custom events admin is a
  // sibling at /admin-events.
  routes: { admin: "/admin" },
  plugins: storagePlugins,
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: " - Evict ICE" },
    components: {
      // A sidebar link to the custom events admin (/admin-events) — one login,
      // both admins reachable from the same nav.
      afterNavLinks: ["/payload/admin/EventsNavLink#EventsNavLink"],
    },
  },
  // Previews use relative URLs so admin saves and uploads stay on the preview host.
  serverURL: isPreview ? undefined : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  cors: allowList,
  csrf: allowList,
  collections: [Pages, People, Entities, Relationships, Sponsors, Press, PressReleases, GroundPhotos, Statements, Letters, LetterSignatures, Products, Orders, AuditLog, Users, Media],
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      // Inline links (used as SourceLinks on the front end). Source citations
      // should open in a new tab by default so readers don't lose their place.
      LinkFeature({
        fields: ({ defaultFields }) =>
          defaultFields.map((field) =>
            "name" in field && field.name === "newTab"
              ? ({ ...field, defaultValue: true } as Field)
              : field,
          ),
      }),
      // Inline brand-colored highlights. `section` follows the Section variant.
      TextStateFeature({
        state: {
          color: {
            default: { label: "Default", css: {} },
            yellow: {
              label: "Yellow highlight",
              css: { color: "#FFD600", "font-weight": "bold" },
            },
            red: {
              label: "Red highlight",
              css: { color: "#DC2626", "font-weight": "bold" },
            },
            section: {
              label: "Section highlight (auto)",
              css: { color: "var(--section-highlight)", "font-weight": "bold" },
            },
          },
        },
      }),
      // Money-bag groups droppable into the copy. Each group is a cluster of
      // bag icons (each ≈ $100k) with an amount, label, payer, and source —
      // rendered side-by-side like the original subsidies graphic.
      BlocksFeature({
        blocks: [
          {
            slug: "moneyBags",
            labels: { singular: "Money Bags", plural: "Money Bags" },
            fields: [
              {
                name: "sources",
                type: "array",
                minRows: 1,
                fields: [
                  {
                    type: "row",
                    fields: [
                      { name: "amount", type: "text", required: true, admin: { width: "30%" } },
                      { name: "label", type: "text", admin: { width: "40%" } },
                      { name: "bags", type: "number", required: true, defaultValue: 1, min: 1, max: 200, admin: { width: "15%" } },
                      { name: "recurring", type: "checkbox", label: "Per year", admin: { width: "15%" } },
                    ],
                  },
                  { name: "payer", type: "text" },
                  {
                    type: "row",
                    fields: [
                      { name: "sourceLabel", type: "text", admin: { width: "50%" } },
                      { name: "sourceHref", type: "text", admin: { width: "50%" } },
                    ],
                  },
                ],
              },
            ],
          },
          // A single button droppable mid-copy. Mirrors ctaButtonsBlock's per-button
          // fields; defaults to "primary" (solid red) since that reads fine on any
          // section background, unlike "outline" which assumes a dark section.
          {
            slug: "richButton",
            labels: { singular: "Button", plural: "Buttons" },
            fields: [
              {
                type: "row",
                fields: [
                  { name: "label", type: "text", required: true, admin: { width: "50%" } },
                  { name: "href", type: "text", required: true, admin: { width: "50%" } },
                ],
              },
              {
                name: "style",
                type: "select",
                defaultValue: "primary",
                options: [
                  { label: "Primary (red)", value: "primary" },
                  { label: "Outline (dark sections only)", value: "outline" },
                ],
              },
              ...layoutFields,
            ],
          },
          // A single photo droppable mid-copy, with the same caption/source
          // convention as imageBlock.
          {
            slug: "richImage",
            labels: { singular: "Photo", plural: "Photos" },
            fields: [
              { name: "image", type: "upload", relationTo: "media", required: true },
              { name: "caption", type: "text" },
              {
                type: "row",
                fields: [
                  { name: "sourceLabel", type: "text", admin: { width: "50%" } },
                  { name: "sourceHref", type: "text", admin: { width: "50%" } },
                ],
              },
              ...layoutFields,
            ],
          },
          // A standalone colored bar droppable mid-copy — same look as the
          // page-level Divider section block, but usable between paragraphs.
          {
            slug: "dividerBlock",
            labels: { singular: "Divider", plural: "Dividers" },
            fields: [
              {
                name: "color",
                type: "select",
                defaultValue: "red",
                options: [
                  { label: "Red", value: "red" },
                  { label: "Yellow", value: "yellow" },
                  { label: "Blue", value: "blue" },
                  { label: "Black", value: "black" },
                  { label: "White", value: "white" },
                ],
              },
            ],
          },
        ],
      }),
    ],
  }),
  secret: process.env.PAYLOAD_SECRET || "dev-secret-change-me",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || "",
      ssl: { rejectUnauthorized: false },
    },
    push: process.env.NODE_ENV !== "production",
    schemaName: "payload",
  }),
  sharp,
});
