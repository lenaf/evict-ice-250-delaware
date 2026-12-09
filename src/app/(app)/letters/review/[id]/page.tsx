import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Section } from "@/components/Section";
import { getPayload } from "@/lib/payload";
import { isValidReviewToken } from "@/lib/letterReview";

interface ReviewPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Review signature", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<string, string> = {
  approved: "Approved, shown on the site",
  declined: "Declined, not shown",
  pending: "Pending review",
};

const BUTTON =
  "font-black text-lg uppercase tracking-wider px-8 py-3 border-2 border-black transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

const ACTIONS = [
  { status: "approved", label: "Approve", className: "bg-[#DC2626] hover:bg-black text-white" },
  { status: "declined", label: "Decline", className: "bg-white hover:bg-black hover:text-white text-black" },
];

// Approve or decline from the alert email's link. The token in the link stands in for an admin login.
const setStatus = async (formData: FormData) => {
  "use server";
  const id = String(formData.get("id"));
  const token = String(formData.get("token"));
  const status = String(formData.get("status"));
  if (!isValidReviewToken(id, token) || !["approved", "declined"].includes(status)) notFound();
  const payload = await getPayload();
  await payload.update({
    collection: "letter-signatures",
    id,
    data: { status: status as "approved" | "declined" },
    overrideAccess: true,
  });
  redirect(`/letters/review/${id}?token=${token}`);
};

export default async function ReviewSignaturePage({ params, searchParams }: ReviewPageProps) {
  const { id } = await params;
  const { token = "" } = await searchParams;
  if (!isValidReviewToken(id, token)) notFound();

  const payload = await getPayload();
  const signature = await payload
    .findByID({ collection: "letter-signatures", id, depth: 1, overrideAccess: true })
    .catch(() => null);
  if (!signature) notFound();
  const letter = typeof signature.letter === "object" ? signature.letter : null;

  const details = [
    ["Letter", letter ? `From ${letter.name}` : ""],
    ["Name", [signature.honorific, signature.name].filter(Boolean).join(" ")],
    ["Title or role", signature.title],
    ["Organization", signature.organization],
    ["Email", signature.email],
  ];

  return (
    <main className="min-h-screen">
      <Section variant="blue" hero>
        <div className="max-w-2xl mx-auto">
          <h1 className="font-black text-4xl md:text-5xl uppercase leading-none mb-4">Review signature</h1>
          <p className="text-xl font-bold">{STATUS_LABELS[signature.status] ?? signature.status}</p>
        </div>
      </Section>
      <Section variant="white">
        <div className="max-w-2xl mx-auto">
          <dl className="border-2 border-black p-6 md:p-8 grid gap-4 mb-8">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm font-bold uppercase tracking-wider text-black/60">{label}</dt>
                <dd className="text-lg">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-4 mb-8">
            {ACTIONS.map((a) => (
              <form key={a.status} action={setStatus}>
                <input type="hidden" name="id" value={signature.id} />
                <input type="hidden" name="token" value={token} />
                <input type="hidden" name="status" value={a.status} />
                <button type="submit" disabled={signature.status === a.status} className={`${BUTTON} ${a.className}`}>
                  {a.label}
                </button>
              </form>
            ))}
          </div>
          <p className="text-sm text-black/60">
            {letter && (
              <>
                <Link href={`/letters/${letter.slug}`} className="underline hover:text-[#DC2626]">
                  View the letter
                </Link>
                {" · "}
              </>
            )}
            <Link href={`/admin/collections/letter-signatures/${signature.id}`} className="underline hover:text-[#DC2626]">
              Edit in admin
            </Link>
          </p>
        </div>
      </Section>
    </main>
  );
}
