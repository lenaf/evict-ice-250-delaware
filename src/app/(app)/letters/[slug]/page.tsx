import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/Section";
import { LETTERS_OG_IMAGE } from "@/lib/metadata";
import { getLetterBySlug, getLetters, getSignersFromLetter } from "@/lib/letters";
import { LetterBody } from "./LetterBody";
import { ShareButton } from "./ShareButton";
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
  const description = `${letter.byline}. Read the letter and see who has signed.`;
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
      <Section variant="blue" pad="compact">
        <div className={`${COLUMN} flex items-center justify-between gap-4`}>
          <Link
            href="/letters"
            className="inline-block font-bold text-sm uppercase tracking-wider text-white/80 hover:text-[#FFD600] transition"
          >
            &larr; All letters
          </Link>
          <ShareButton title={`${letter.title}: ${letter.name}`} />
        </div>
      </Section>

      <Section variant="white">
        <article className={COLUMN}>
          <h1 className="font-black text-3xl uppercase mb-2">{letter.title}</h1>
          <p className="text-xl font-bold mb-8">{letter.byline}</p>
          <LetterBody content={letter.body} />
        </article>
      </Section>

      <Section variant="black" id="signers" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-2">Signatories</h2>
          <p className="text-lg text-white/60 mb-1">
            {signers.length}{" "}
            {signers.length === 1 ? `${letter.name.toLowerCase().replace(/s$/, "")} has` : `${letter.name.toLowerCase()} have`} signed
          </p>
          <p className="text-sm text-white/60 mb-8">Titles and organizations are listed for identification only.</p>
          <SignerList signers={signers} />
        </div>
      </Section>

      <Section variant="blue" id="sign" className="scroll-mt-24">
        <div className={COLUMN}>
          <h2 className="font-black text-3xl md:text-4xl uppercase mb-6">Add your name</h2>
          <div className="bg-white text-black border-2 border-black p-6 md:p-8">
            <SignLetterForm askHonorific={!!letter.askHonorific} letter={letter.slug} titleExamples={letter.titleExamples} />
          </div>
        </div>
      </Section>
    </main>
  );
}
