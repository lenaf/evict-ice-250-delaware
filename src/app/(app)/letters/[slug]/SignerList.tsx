import React from "react";
import type { PublicSigner } from "@/lib/letters";

interface SignerListProps {
  signers: PublicSigner[];
}

// Title, dropped when the honorific already says it (Pastor Jane Doe, Pastor).
const getTitleFromSigner = ({ honorific, title }: PublicSigner) =>
  title && honorific?.toLowerCase().includes(title.toLowerCase()) ? null : title;

// Signers alphabetized by name as written.
export const SignerList: React.FC<SignerListProps> = ({ signers }) => {
  const sorted = [...signers].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

  return (
    <ol className="grid sm:grid-cols-2 gap-x-10 gap-y-5">
      {sorted.map((s) => {
        const details = [getTitleFromSigner(s), s.organization].filter(Boolean).join(", ");
        return (
          <li key={s.id}>
            <p className="font-bold text-lg leading-snug">{[s.honorific, s.name].filter(Boolean).join(" ")}</p>
            {details && <p className="text-sm text-white/60 leading-snug">{details}</p>}
          </li>
        );
      })}
    </ol>
  );
};
