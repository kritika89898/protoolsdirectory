import { getAdminUser } from "@/app/admin/auth";
import { getD1 } from "@/db";

export async function GET(request: Request) {
  const user = await getAdminUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const requested = new URL(request.url).searchParams.get("status") || "pending";
  const status = ["pending", "approved", "rejected", "all"].includes(requested) ? requested : "pending";
  const db = getD1();
  const query = status === "all"
    ? "SELECT * FROM submissions ORDER BY created_at DESC LIMIT 100"
    : "SELECT * FROM submissions WHERE status = ? ORDER BY created_at DESC LIMIT 100";
  const result = status === "all" ? await db.prepare(query).all() : await db.prepare(query).bind(status).all();
  return Response.json({ submissions: result.results, reviewer: { email: user.email, name: user.displayName } });
}
