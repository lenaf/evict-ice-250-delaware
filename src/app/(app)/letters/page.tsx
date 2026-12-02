import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { getLetters } from "@/lib/letters";

const title = "Public Letters";
const description =
  "Read and sign the public calls to Evict ICE from Western New York community leaders and faith leaders.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, images: DEFAULT_OG_IMAGE },
};

// Refreshed when a letter changes (revalidate hook) or every 5 minutes.
export const revalidate = 300;

// Byline with the letter's name (e.g. "Faith Leaders") set heavier when the byline ends with it.
const Byline: React.FC<{ byline: string; name: string }> = ({ byline, name }) => {
  if (!byline.endsWith(name)) return <>{byline}</>;
  return (
    <>
      {byline.slice(0, -name.length)}
      <span className="font-black">{name}</span>
    </>
  );
};

export default async function LettersPage() {
  const letters = await getLetters();

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <h1 className="font-black text-4xl md:text-5xl uppercase leading-none mb-4">{title}</h1>
        <p className="text-lg md:text-xl max-w-2xl">{description}</p>
      </Section>
      {/* Each letter spans two shared rows (byline, button) so buttons line up across columns. */}
      <Section variant="white" innerClassName="grid md:grid-cols-2 gap-x-16">
        {letters.map((letter) => (
          <Link
            key={letter.id}
            href={`/letters/${letter.slug}`}
            className="group grid grid-rows-subgrid row-span-2 justify-items-start mb-12 md:mb-0 last:mb-0"
          >
            <h2 className="font-medium text-2xl md:text-3xl normal-case leading-tight mb-6">
              <Byline byline={letter.byline} name={letter.name} />
            </h2>
            <span className="self-start inline-block bg-[#DC2626] group-hover:bg-black text-white font-black text-lg uppercase tracking-wider px-8 py-4 border-2 border-black transition">
              Read &amp; Sign &rarr;
            </span>
          </Link>
        ))}
      </Section>
    </main>
  );
}
