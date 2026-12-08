import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { LETTERS_OG_IMAGE } from "@/lib/metadata";
import { getLetterBySlug, getLetters, getSignersFromLetter } from "@/lib/letters";
import { LetterBody } from "./LetterBody";
import { SavePdfButton } from "./SavePdfButton";
import { SignerList } from "./SignerList";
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
  const url = `/letters/${letter.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: LETTERS_OG_IMAGE },
  };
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
        <div className={COLUMN}>
          <div className="flex justify-end mb-3">
            <SavePdfButton />
          </div>
          <article className="print-only-this border-2 border-black/10 p-6 md:p-12">
            <div className="hidden print:block mb-8">
              <h1 className="font-black text-3xl uppercase mb-2">{letter.title}</h1>
              <p className="text-xl font-bold">{letter.byline}</p>
            </div>
            <LetterBody content={letter.body} />
          </article>
        </div>
      </Section>

      <Section variant="black" id="signers" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-2">Signed by</h2>
          <p className="text-lg text-white/60 mb-8">
            {signers.length}{" "}
            {signers.length === 1 ? `${letter.name.toLowerCase().replace(/s$/, "")} has` : `${letter.name.toLowerCase()} have`} signed
          </p>
          <SignerList signers={signers} />
        </div>
      </Section>

      <Section variant="blue" id="sign" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-6">Add your name</h2>
          <div className="bg-white text-black border-2 border-black p-6 md:p-8">
            <SignLetterForm letter={letter.slug} titleExamples={letter.titleExamples} />
          </div>
        </div>
      </Section>
    </main>
  );
}
