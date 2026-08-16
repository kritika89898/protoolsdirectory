import { getCatalogResources } from "@/db/catalog";

export async function GET() {
  try {
    return Response.json({ resources: await getCatalogResources() }, { headers: { "cache-control": "public, max-age=60" } });
  } catch {
    return Response.json({ error: "Catalog database unavailable." }, { status: 503 });
  }
}
