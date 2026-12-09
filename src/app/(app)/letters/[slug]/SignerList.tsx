import React from "react";
import type { PublicSigner } from "@/lib/letters";

interface SignerListProps {
  signers: PublicSigner[];
}

// Signers alphabetized by name as written.
export const SignerList: React.FC<SignerListProps> = ({ signers }) => {
  const sorted = [...signers].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

  return (
    <ol className="grid sm:grid-cols-2 gap-x-10 gap-y-5">
      {sorted.map((s) => (
        <li key={s.id}>
          <p className="font-bold text-lg leading-snug">{[s.honorific, s.name].filter(Boolean).join(" ")}</p>
          {(s.title || s.organization) && (
            <p className="text-sm text-white/60 leading-snug">{[s.title, s.organization].filter(Boolean).join(", ")}</p>
          )}
        </li>
      ))}
    </ol>
  );
};
