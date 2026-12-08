import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { LETTERS_OG_IMAGE } from "@/lib/metadata";
import { getLetters, getSignersFromLetter } from "@/lib/letters";

const title = "Public Letters";
const description = "Read the public calls to Evict ICE and see who has signed.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "/letters", images: LETTERS_OG_IMAGE },
  alternates: { canonical: "/letters" },
};

// Refreshed when a letter or signature changes (revalidate hooks) or every 5 minutes.
export const revalidate = 300;

const LINK =
  "inline-block bg-white hover:bg-black text-black hover:text-white font-black text-sm uppercase tracking-wider px-5 py-3 border-2 border-black transition cursor-pointer";

export default async function LettersPage() {
  const letters = await getLetters();
  const signersByLetter = await Promise.all(letters.map((l) => getSignersFromLetter(l.id)));

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <h1 className="font-black text-4xl md:text-6xl uppercase leading-none mb-4">{title}</h1>
        <p className="text-lg md:text-xl max-w-2xl">{description}</p>
      </Section>
      <Section variant="white" innerClassName="grid gap-6 md:grid-cols-2">
        {letters.map((letter, i) => {
          const href = `/letters/${letter.slug}`;
          const count = signersByLetter[i].length;
          return (
            <article key={letter.id} className="relative bg-white border-2 border-black hover:border-[#DC2626] p-6 md:p-8 transition">
              <h2 className="font-black text-2xl md:text-3xl leading-tight mb-1">
                {/* Covers the whole card so it opens the letter; the buttons sit above it. */}
                <Link href={href} className="after:absolute after:inset-0">
                  From {letter.name}
                </Link>
              </h2>
              <p className="font-bold text-black/60 mb-6">
                {count} {count === 1 ? "signatory" : "signatories"}
              </p>
              <div className="relative flex flex-wrap gap-3">
                <Link href={href} className={LINK}>
                  Read the letter
                </Link>
                <Link href={`${href}#signers`} className={LINK}>
                  See who signed
                </Link>
              </div>
            </article>
          );
        })}
      </Section>
    </main>
  );
}
