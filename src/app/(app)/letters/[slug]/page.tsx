import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { getLetterBySlug, getLetters, getSignersFromLetter } from "@/lib/letters";
import { LetterBody } from "./LetterBody";
import { SignLetterForm } from "./SignLetterForm";

interface LetterPageProps {
  params: Promise<{ slug: string }>;
}

// Refreshed when a letter or signature changes (revalidate hooks) or every 5 minutes.
export const revalidate = 300;

export const generateStaticParams = async () => (await getLetters()).map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: LetterPageProps): Promise<Metadata> {
  const letter = await getLetterBySlug((await params).slug);
  if (!letter) return {};
  const title = `${letter.title}: ${letter.name}`;
  const description = `${letter.byline}. Read the letter and add your name.`;
  return { title, description, openGraph: { title, description, images: DEFAULT_OG_IMAGE } };
}

// One centered reading column; every section lines up on its left edge.
const COLUMN = "max-w-3xl mx-auto";

export default async function LetterPage({ params }: LetterPageProps) {
  const letter = await getLetterBySlug((await params).slug);
  if (!letter) notFound();
  const signers = await getSignersFromLetter(letter.id);

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <div className={COLUMN}>
          <Link
            href="/letters"
            className="inline-block mb-5 font-bold text-sm uppercase tracking-wider text-white/80 hover:text-[#FFD600] transition"
          >
            &larr; All letters
          </Link>
          <h1 className="font-black text-4xl md:text-5xl uppercase leading-none mb-4">{letter.title}</h1>
          <p className="text-2xl md:text-3xl font-bold mb-8">{letter.byline}</p>
          <a
            href="#sign"
            className="inline-block bg-[#DC2626] hover:bg-black text-white font-black text-lg uppercase tracking-wider px-8 py-4 border-2 border-black transition cursor-pointer"
          >
            Add your name &darr;
          </a>
        </div>
      </Section>

      <Section variant="white">
        <article className={COLUMN}>
          <LetterBody content={letter.body} />
        </article>
      </Section>

      <Section variant="black">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-2">Signed by</h2>
          <p className="text-lg text-white/60 mb-8">
            {signers.length} {signers.length === 1 ? "person has" : "people have"} signed
          </p>
          {signers.length > 0 && (
            <ol className="grid sm:grid-cols-2 gap-x-10 gap-y-5">
              {signers.map((s) => (
                <li key={s.id}>
                  <p className="font-bold text-lg leading-snug">{s.name}</p>
                  {(s.title || s.organization) && (
                    <p className="text-sm text-white/60 leading-snug">
                      {[s.title, s.organization].filter(Boolean).join(", ")}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </Section>

      <Section variant="blue" id="sign" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-6">Add your name</h2>
          <div className="bg-white text-black border-2 border-black p-6 md:p-8">
            <SignLetterForm letter={letter.slug} />
          </div>
        </div>
      </Section>
    </main>
  );
}
