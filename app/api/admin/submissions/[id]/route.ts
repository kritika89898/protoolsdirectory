import { getAdminUser } from "@/app/admin/auth";
import { getD1 } from "@/db";

type RouteProps = { params: Promise<{ id: string }> };
type ReviewPayload = { action?: string; name?: string; officialUrl?: string; primaryTask?: string; notes?: string; resourceType?: string; category?: string; verificationStatus?: string };
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const slugify = (value: string) => value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "resource";

export async function PATCH(request: Request, { params }: RouteProps) {
  const user = await getAdminUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = Number.parseInt((await params).id, 10);
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Invalid submission." }, { status: 400 });
  const payload = (await request.json()) as ReviewPayload;
  const action = clean(payload.action, 20);
  if (!["update", "approve", "reject"].includes(action)) return Response.json({ error: "Invalid review action." }, { status: 400 });

  const db = getD1();
  const submission = await db.prepare("SELECT * FROM submissions WHERE id = ? LIMIT 1").bind(id).first<Record<string, unknown>>();
  if (!submission) return Response.json({ error: "Submission not found." }, { status: 404 });
  if (submission.status !== "pending" && action !== "update") return Response.json({ error: "This submission has already been reviewed." }, { status: 409 });

  const name = clean(payload.name ?? submission.name, 100);
  const officialUrl = clean(payload.officialUrl ?? submission.official_url, 500);
  const primaryTask = clean(payload.primaryTask ?? submission.primary_task, 240);
  const notes = clean(payload.notes ?? submission.notes, 2000);
  if (!name || !officialUrl || !primaryTask) return Response.json({ error: "Name, URL, and primary task are required." }, { status: 400 });
  let parsed: URL; try { parsed = new URL(officialUrl); } catch { return Response.json({ error: "Enter a valid URL." }, { status: 400 }); }
  if (!["http:", "https:"].includes(parsed.protocol)) return Response.json({ error: "URL must use HTTP or HTTPS." }, { status: 400 });

  if (action === "update") {
    await db.prepare("UPDATE submissions SET name = ?, official_url = ?, primary_task = ?, notes = ? WHERE id = ? AND status = 'pending'").bind(name, parsed.toString(), primaryTask, notes, id).run();
    return Response.json({ ok: true, status: "pending" });
  }
  if (action === "reject") {
    await db.prepare("UPDATE submissions SET name = ?, official_url = ?, primary_task = ?, notes = ?, status = 'rejected', reviewed_at = CURRENT_TIMESTAMP, reviewed_by_email = ? WHERE id = ?").bind(name, parsed.toString(), primaryTask, notes, user.email, id).run();
    return Response.json({ ok: true, status: "rejected" });
  }

  const duplicate = await db.prepare("SELECT id FROM resources WHERE official_url = ? LIMIT 1").bind(parsed.toString()).first();
  if (duplicate) return Response.json({ error: "This website already exists in the directory." }, { status: 409 });
  const resourceType = ["web_utility", "interactive", "reference_site", "developer_resource"].includes(clean(payload.resourceType, 40)) ? clean(payload.resourceType, 40) : "web_utility";
  const verificationStatus = ["verified", "partially_verified"].includes(clean(payload.verificationStatus, 40)) ? clean(payload.verificationStatus, 40) : "partially_verified";
  const category = clean(payload.category, 100);
  const categoryRow = category ? await db.prepare("SELECT id FROM categories WHERE name = ? LIMIT 1").bind(category).first<{ id: number }>() : null;
  const maxRow = await db.prepare("SELECT COALESCE(MAX(id), 0) AS max_id FROM resources").first<{ max_id: number }>();
  const resourceId = Number(maxRow?.max_id || 0) + 1;
  let slug = slugify(name);
  for (let suffix = 2; await db.prepare("SELECT id FROM resources WHERE slug = ? LIMIT 1").bind(slug).first(); suffix++) slug = `${slugify(name)}-${suffix}`;
  const domain = parsed.hostname.replace(/^www\./, "");
  const summary = notes ? notes.split(/\r?\n/)[0].slice(0, 400) : `A web resource that helps users ${primaryTask.charAt(0).toLowerCase()}${primaryTask.slice(1)}.`;
  const statements = [
    db.prepare("INSERT INTO resources (id, slug, name, official_url, canonical_domain, resource_type, is_ai, primary_task, summary, pricing, verification_status, published) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 'unknown', ?, 1)").bind(resourceId, slug, name, parsed.toString(), domain, resourceType, primaryTask, summary, verificationStatus),
    db.prepare("INSERT INTO tasks (resource_id, sort_order, search_phrase) VALUES (?, 0, ?)").bind(resourceId, primaryTask),
    db.prepare("UPDATE submissions SET name = ?, official_url = ?, primary_task = ?, notes = ?, status = 'approved', reviewed_at = CURRENT_TIMESTAMP, reviewed_by_email = ? WHERE id = ? AND status = 'pending'").bind(name, parsed.toString(), primaryTask, notes, user.email, id),
  ];
  if (categoryRow) statements.push(db.prepare("INSERT INTO resource_categories (resource_id, category_id) VALUES (?, ?)").bind(resourceId, categoryRow.id));
  await db.batch(statements);
  return Response.json({ ok: true, status: "approved", resource: { id: resourceId, slug } });
}
