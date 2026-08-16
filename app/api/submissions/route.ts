import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { submissions } from "@/db/schema";

type SubmissionPayload = {
  name?: string;
  officialUrl?: string;
  submitterName?: string;
  submitterEmail?: string;
  relationship?: string;
  primaryTask?: string;
  notes?: string;
  website?: string;
};

const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as SubmissionPayload;
    if (payload.website) return Response.json({ ok: true }, { status: 202 });

    const name = clean(payload.name, 100);
    const officialUrl = clean(payload.officialUrl, 500);
    const submitterName = clean(payload.submitterName, 100);
    const submitterEmail = clean(payload.submitterEmail, 180).toLowerCase();
    const relationship = clean(payload.relationship, 40);
    const primaryTask = clean(payload.primaryTask, 240);
    const notes = clean(payload.notes, 2000);

    if (!name || !officialUrl || !submitterName || !submitterEmail || !relationship || !primaryTask) {
      return Response.json({ error: "Please complete every required field." }, { status: 400 });
    }
    if (!/^\S+@\S+\.\S+$/.test(submitterEmail)) {
      return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    let parsedUrl: URL;
    try { parsedUrl = new URL(officialUrl); } catch { return Response.json({ error: "Enter a valid website URL." }, { status: 400 }); }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return Response.json({ error: "The website must use HTTP or HTTPS." }, { status: 400 });
    }

    const db = getDb();
    const existing = await db.select({ id: submissions.id }).from(submissions).where(and(eq(submissions.officialUrl, parsedUrl.toString()), eq(submissions.status, "pending"))).limit(1);
    if (existing.length) return Response.json({ error: "This website is already waiting for review." }, { status: 409 });

    const [submission] = await db.insert(submissions).values({
      name,
      officialUrl: parsedUrl.toString(),
      submitterName,
      submitterEmail,
      relationship,
      primaryTask,
      notes,
      status: "pending",
    }).returning({ id: submissions.id, status: submissions.status });

    return Response.json({ submission }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    return Response.json({ error: message.includes("binding `DB`") ? "Submissions are temporarily unavailable." : "We could not save this submission." }, { status: 500 });
  }
}
