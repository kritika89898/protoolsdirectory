import { getD1 } from "./index";

export type CatalogResource = {
  id: number;
  slug: string;
  name: string;
  url: string;
  domain: string;
  type: string;
  isAi: boolean;
  primaryTask: string;
  summary: string;
  pricing: string;
  loginRequired: boolean | null;
  installationRequired: boolean | null;
  verificationStatus: string;
  categories: string[];
  tasks: string[];
  features: string[];
};

type ResourceRow = { id: number; slug: string; name: string; official_url: string; canonical_domain: string; resource_type: string; is_ai: number; primary_task: string; summary: string; pricing: string; login_required: number | null; installation_required: number | null; verification_status: string };
type TaskRow = { resource_id: number; search_phrase: string };
type FeatureRow = { resource_id: number; feature: string };
type CategoryRow = { resource_id: number; name: string };

export async function getCatalogResources(): Promise<CatalogResource[]> {
  const d1 = getD1();
  const [resourceResult, taskResult, featureResult, categoryResult] = await d1.batch([
    d1.prepare("SELECT id, slug, name, official_url, canonical_domain, resource_type, is_ai, primary_task, summary, pricing, login_required, installation_required, verification_status FROM resources WHERE published = 1 ORDER BY name"),
    d1.prepare("SELECT t.resource_id, t.search_phrase FROM tasks t JOIN resources r ON r.id = t.resource_id WHERE r.published = 1 ORDER BY t.resource_id, t.sort_order"),
    d1.prepare("SELECT f.resource_id, f.feature FROM features f JOIN resources r ON r.id = f.resource_id WHERE r.published = 1 ORDER BY f.resource_id, f.sort_order"),
    d1.prepare("SELECT rc.resource_id, c.name FROM resource_categories rc JOIN categories c ON c.id = rc.category_id JOIN resources r ON r.id = rc.resource_id WHERE r.published = 1 ORDER BY rc.resource_id, c.name"),
  ]);

  const tasks = group<TaskRow>(taskResult.results as TaskRow[], "search_phrase");
  const features = group<FeatureRow>(featureResult.results as FeatureRow[], "feature");
  const categories = group<CategoryRow>(categoryResult.results as CategoryRow[], "name");
  return (resourceResult.results as ResourceRow[]).map((row) => ({
    id: row.id, slug: row.slug, name: row.name, url: row.official_url, domain: row.canonical_domain,
    type: row.resource_type, isAi: Boolean(row.is_ai), primaryTask: row.primary_task, summary: row.summary,
    pricing: row.pricing, loginRequired: nullableBoolean(row.login_required), installationRequired: nullableBoolean(row.installation_required),
    verificationStatus: row.verification_status, categories: categories.get(row.id) || [], tasks: tasks.get(row.id) || [], features: features.get(row.id) || [],
  }));
}

export async function getCatalogResourceBySlug(slug: string) {
  const resources = await getCatalogResources();
  return resources.find((resource) => resource.slug === slug);
}

function group<T extends { resource_id: number }>(rows: T[], key: keyof T) {
  const map = new Map<number, string[]>();
  rows.forEach((row) => map.set(row.resource_id, [...(map.get(row.resource_id) || []), String(row[key])]));
  return map;
}

function nullableBoolean(value: number | null) { return value === null ? null : Boolean(value); }
