"use client";

import { useState } from "react";

interface SignLetterFormProps {
  /** Show the Honorific box (Reverend, Doctor) before Full name. */
  askHonorific?: boolean;
  /** The letter's slug. */
  letter: string;
  /** Placeholder for the Title box. */
  titleExamples?: string | null;
}

const INPUT =
  "w-full px-3 py-2 bg-white border-2 border-black text-base text-black placeholder:text-black/40 focus:outline-none focus:border-[#DC2626]";

const FIELDS = [
  { name: "honorific", label: "Honorific", autoComplete: "honorific-prefix", placeholder: "e.g. Reverend, Doctor, Rabbi" },
  { name: "name", label: "Full name *", autoComplete: "name" },
  { name: "title", label: "Title or role *", autoComplete: "organization-title" },
  { name: "organization", label: "Organization or congregation", autoComplete: "organization" },
  { name: "email", label: "Email * (never shown)", autoComplete: "email", type: "email" },
] as const;

type Values = Record<(typeof FIELDS)[number]["name"] | "website", string>;

export const SignLetterForm: React.FC<SignLetterFormProps> = ({ askHonorific = false, letter, titleExamples }) => {
  const [values, setValues] = useState<Values>({ honorific: "", name: "", title: "", organization: "", email: "", website: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "already" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const complete = [values.name, values.title, values.email].every((v) => v.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/letters/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, letter }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setStatus(data.already ? "already" : "done");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  };

  if (status === "done" || status === "already") {
    return (
      <div className="text-center py-6">
        <p className="font-black text-3xl mb-2">{status === "done" ? "Thank you for signing!" : "You’ve already signed."}</p>
        <p className="text-black/70">
          {status === "done" && "We’ll confirm your signature before your name is listed. "}
          Share this letter so others can add their names.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {FIELDS.filter((f) => askHonorific || f.name !== "honorific").map((f) => (
          <label key={f.name} className="block">
            <span className="block text-sm font-bold mb-1">{f.label}</span>
            <input
              type={"type" in f ? f.type : "text"}
              name={f.name}
              autoComplete={f.autoComplete}
              placeholder={"placeholder" in f ? f.placeholder : f.name === "title" && titleExamples ? `e.g. ${titleExamples}` : undefined}
              maxLength={200}
              value={values[f.name]}
              onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              className={INPUT}
            />
          </label>
        ))}
      </div>
      {/* Honeypot: hidden from people, filled by bots. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={values.website}
        onChange={(e) => setValues({ ...values, website: e.target.value })}
        className="hidden"
      />
      <p className="text-sm text-black/60">
        We confirm each signature before listing it. Once confirmed, your name, title or role, and organization appear publicly with the letter. Your email stays private and is only used to confirm.
      </p>
      <button
        type="submit"
        disabled={!complete || status === "sending"}
        className="w-full bg-[#DC2626] hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-white font-black text-lg tracking-wider py-3 px-6 border-2 border-black uppercase transition"
      >
        {status === "sending" ? "Signing…" : "Sign the letter"}
      </button>
      {status === "error" && <p className="text-[#DC2626] text-sm text-center">{errorMsg}</p>}
    </form>
  );
};
