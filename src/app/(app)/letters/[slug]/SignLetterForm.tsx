"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SignLetterFormProps {
  /** The letter's slug. */
  letter: string;
}

const INPUT =
  "w-full px-3 py-2 bg-white border-2 border-black text-base text-black placeholder:text-black/40 focus:outline-none focus:border-[#DC2626]";

export const SignLetterForm: React.FC<SignLetterFormProps> = ({ letter }) => {
  const router = useRouter();
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "already" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/letters/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter, name, title, website }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setStatus(data.already ? "already" : "done");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  };

  if (status === "done" || status === "already") {
    return (
      <div className="text-center py-6">
        <p className="font-black text-3xl mb-2">{status === "done" ? "Thank you for signing!" : "You’ve already signed."}</p>
        <p className="text-black/70">Share this letter so others can add their names.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="block text-sm font-bold mb-1">Full name *</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={INPUT}
          />
        </label>
        <label className="block">
          <span className="block text-sm font-bold mb-1">Title</span>
          <input
            type="text"
            name="title"
            autoComplete="organization-title"
            placeholder="e.g. Pastor, Executive Director"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={INPUT}
          />
        </label>
      </div>
      {/* Honeypot: hidden from people, filled by bots. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
      />
      <p className="text-sm text-black/60">Your name and title will be listed publicly with the letter.</p>
      <button
        type="submit"
        disabled={!name.trim() || status === "sending"}
        className="w-full bg-[#DC2626] hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-white font-black text-lg tracking-wider py-3 px-6 border-2 border-black uppercase transition"
      >
        {status === "sending" ? "Signing…" : "Sign the letter"}
      </button>
      {status === "error" && <p className="text-[#DC2626] text-sm text-center">{errorMsg}</p>}
    </form>
  );
};
