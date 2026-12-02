import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { LETTERS_OG_IMAGE } from "@/lib/metadata";
import { getLetters, getSignersFromLetter } from "@/lib/letters";

const title = "Public Letters";
const description = "Read and sign the public calls to Evict ICE.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "/letters", images: LETTERS_OG_IMAGE },
  alternates: { canonical: "/letters" },
};

// Refreshed when a letter or signature changes (revalidate hooks) or every 5 minutes.
export const revalidate = 300;

export default async function LettersPage() {
  const letters = await getLetters();
  const counts = await Promise.all(letters.map(async (l) => (await getSignersFromLetter(l.id)).length));

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <h1 className="font-black text-4xl md:text-6xl uppercase leading-none mb-4">{title}</h1>
        <p className="text-lg md:text-xl max-w-2xl">{description}</p>
      </Section>
      <Section variant="white" innerClassName="grid gap-6 md:grid-cols-2">
        {letters.map((letter, i) => (
          <Link
            key={letter.id}
            href={`/letters/${letter.slug}`}
            className="group block bg-white border-2 border-black hover:border-[#DC2626] p-6 md:p-8 transition"
          >
            <h2 className="font-black text-2xl md:text-3xl leading-tight mb-6">From {letter.name}</h2>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold">
                {counts[i]} {counts[i] === 1 ? "signature" : "signatures"}
              </span>
              <span className="font-black text-sm uppercase tracking-wider text-[#DC2626] group-hover:underline underline-offset-4">
                Read &amp; sign &rarr;
              </span>
            </div>
          </Link>
        ))}
      </Section>
    </main>
  );
}
