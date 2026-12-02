import type { Metadata } from "next";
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
          <h1 className="font-black text-4xl md:text-5xl uppercase leading-none mb-4">{letter.title}</h1>
          <p className="text-2xl md:text-3xl font-bold">{letter.byline}</p>
        </div>
      </Section>

      <Section variant="white">
        <article className={COLUMN}>
          <LetterBody content={letter.body} />
        </article>
      </Section>

      <Section variant="blue" id="sign" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-6">Sign the letter</h2>
          <div className="bg-white text-black border-2 border-black p-6 md:p-8">
            <SignLetterForm letter={letter.slug} />
          </div>
        </div>
      </Section>

      <Section variant="black">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-2">Signed by</h2>
          <p className="text-white/60 mb-6">
            {signers.length} {signers.length === 1 ? "signature" : "signatures"}
          </p>
          {signers.length > 0 && (
            <ol className="bg-white text-black divide-y-2 divide-black/10 border-2 border-black">
              {signers.map((s) => (
                <li key={s.id} className="px-4 py-3">
                  <span className="font-bold">{s.name}</span>
                  {(s.title || s.organization) && (
                    <span className="text-black/70">, {[s.title, s.organization].filter(Boolean).join(", ")}</span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </Section>
    </main>
  );
}
