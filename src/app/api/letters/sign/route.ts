import { NextResponse } from "next/server";
import { getPayload } from "@/lib/payload";
import { getSiteUrl } from "@/lib/calendar";
import { sendPendingSignatureEmail } from "@/lib/email";
import { getReviewTokenFromId } from "@/lib/letterReview";

const MAX = 200;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, MAX) : "");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: bots fill every field. Pretend it worked.
  if (clean(body.website)) return NextResponse.json({ ok: true });

  const slug = clean(body.letter);
  const honorific = clean(body.honorific);
  const name = clean(body.name);
  const title = clean(body.title);
  const organization = clean(body.organization);
  const email = clean(body.email).toLowerCase();
  if (!slug || !name || !title || !email) {
    return NextResponse.json({ error: "Name, title or role, and email are required." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "That email doesn’t look right." }, { status: 400 });
  }

  try {
    const payload = await getPayload();
    const found = await payload.find({ collection: "letters", where: { slug: { equals: slug } }, limit: 1, depth: 0 });
    const letterDoc = found.docs[0];
    const letter = letterDoc?.id;
    if (!letter) return NextResponse.json({ error: "Letter not found." }, { status: 404 });

    // Same name + title on the same letter counts as already signed.
    const existing = await payload.find({
      collection: "letter-signatures",
      where: { and: [{ letter: { equals: letter } }, { name: { equals: name } }, { title: { equals: title } }] },
      limit: 1,
      overrideAccess: true,
    });
    if (existing.docs.length) return NextResponse.json({ ok: true, already: true });

    const signature = await payload.create({
      collection: "letter-signatures",
      data: {
        letter,
        honorific,
        name,
        title,
        organization,
        email,
        signedAt: new Date().toISOString(),
        source: "online",
        status: "pending",
      },
      overrideAccess: true,
    });

    // The signature is saved either way; a failed alert only gets logged.
    const alertTo = (letterDoc.alertEmails ?? []).map((a) => a.email);
    if (alertTo.length) {
      try {
        const reviewUrl = `${getSiteUrl()}/letters/review/${signature.id}?token=${getReviewTokenFromId(signature.id)}`;
        await sendPendingSignatureEmail(alertTo, { honorific, name, title, organization, email }, letterDoc.name, reviewUrl);
      } catch (err) {
        console.error("[letters/sign] alert email failed:", err);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[letters/sign] failed:", err);
    return NextResponse.json({ error: "Couldn't save your signature. Please try again." }, { status: 500 });
  }
}
