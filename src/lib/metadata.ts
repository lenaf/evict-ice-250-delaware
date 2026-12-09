// Default OG image for pages that don't have a more specific photo. Open
// Graph doesn't merge nested objects across layouts, so any page that sets
// its own `openGraph` needs to repeat this (or its own `images`) to keep a
// preview image.
export const DEFAULT_OG_IMAGE = [
  {
    url: "/og-image.png",
    width: 1200,
    height: 630,
    alt: "Evict ICE from 250 Delaware - Buffalo, NY Community Campaign",
  },
];

// Preview image for /letters and each letter page.
export const LETTERS_OG_IMAGE = [
  {
    url: "/photos/campaign/letters-og.jpg",
    width: 1200,
    height: 630,
    alt: "200+ faith and community leaders join public call to Evict ICE from 250 Delaware",
  },
];
