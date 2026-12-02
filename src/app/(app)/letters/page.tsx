import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { getLetters, getSignersFromLetter } from "@/lib/letters";

const title = "Public Letters";
const description =
  "Read and sign the public calls to Evict ICE from Western New York community leaders and faith leaders.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, images: DEFAULT_OG_IMAGE },
};

// Refreshed when a letter or signature changes (revalidate hooks) or every 5 minutes.
export const revalidate = 300;

export default async function LettersPage() {
  const letters = await getLetters();
  const counts = await Promise.all(letters.map(async (l) => (await getSignersFromLetter(l.id)).length));

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <h1 className="font-black text-4xl md:text-6xl uppercase leading-none mb-4">Public Letters</h1>
        <p className="text-lg md:text-xl max-w-2xl">{description}</p>
      </Section>
      <Section variant="white" innerClassName="grid gap-6 md:grid-cols-2">
        {letters.map((letter, i) => (
          <Link
            key={letter.id}
            href={`/letters/${letter.slug}`}
            className="block bg-white border-2 border-black hover:border-[#DC2626] p-6 md:p-8 transition"
          >
            <p className="font-black text-sm uppercase tracking-wider text-[#DC2626] mb-2">{letter.name}</p>
            <h2 className="font-black text-2xl md:text-3xl leading-tight mb-1">{letter.title}</h2>
            <p className="text-black/60 mb-6">{letter.byline}</p>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold">
                {counts[i]} {counts[i] === 1 ? "signature" : "signatures"}
              </span>
              <span className="bg-[#DC2626] text-white font-black uppercase tracking-wider px-4 py-2 border-2 border-[#DC2626]">
                Read &amp; Sign
              </span>
            </div>
          </Link>
        ))}
      </Section>
    </main>
  );
}
