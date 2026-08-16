import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const resources = JSON.parse(readFileSync(resolve("data/resources.json"), "utf8"));
const q = (value) => value === null || value === undefined ? "NULL" : `'${String(value).replaceAll("'", "''")}'`;
const b = (value) => value === null || value === undefined ? "NULL" : value ? "1" : "0";
const slugify = (value) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rows = (items) => items.map((item) => `  (${item.join(", ")})`).join(",\n");

const categoryNames = [...new Set(resources.flatMap((resource) => resource.categories))].sort();
const categoryIds = new Map(categoryNames.map((name, index) => [name, index + 1]));
let taskId = 0;
let featureId = 0;

const sql = `PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  official_url TEXT NOT NULL UNIQUE,
  canonical_domain TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  is_ai INTEGER NOT NULL DEFAULT 0,
  primary_task TEXT NOT NULL,
  summary TEXT NOT NULL,
  pricing TEXT NOT NULL DEFAULT 'unknown',
  login_required INTEGER,
  installation_required INTEGER,
  verification_status TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  search_phrase TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS features (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  feature TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS resource_categories (
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (resource_id, category_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  official_url TEXT NOT NULL,
  submitter_name TEXT NOT NULL,
  submitter_email TEXT NOT NULL,
  relationship TEXT NOT NULL,
  primary_task TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_resources_slug ON resources(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_resources_official_url ON resources(official_url);
CREATE INDEX IF NOT EXISTS idx_tasks_resource_id ON tasks(resource_id);
CREATE INDEX IF NOT EXISTS idx_features_resource_id ON features(resource_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_submissions_status_created_at ON submissions(status, created_at);

INSERT OR IGNORE INTO resources (id, slug, name, official_url, canonical_domain, resource_type, is_ai, primary_task, summary, pricing, login_required, installation_required, verification_status, published) VALUES
${rows(resources.map((resource) => [resource.id, q(resource.slug), q(resource.name), q(resource.url), q(resource.domain), q(resource.type), b(resource.isAi), q(resource.primaryTask), q(resource.summary), q(resource.pricing), b(resource.loginRequired), b(resource.installationRequired), q(resource.verificationStatus), 1]))};

INSERT OR IGNORE INTO categories (id, name, slug) VALUES
${rows(categoryNames.map((name) => [categoryIds.get(name), q(name), q(slugify(name))]))};

INSERT OR IGNORE INTO tasks (id, resource_id, sort_order, search_phrase) VALUES
${rows(resources.flatMap((resource) => resource.tasks.map((task, index) => [++taskId, resource.id, index, q(task)])))};

INSERT OR IGNORE INTO features (id, resource_id, sort_order, feature) VALUES
${rows(resources.flatMap((resource) => resource.features.map((feature, index) => [++featureId, resource.id, index, q(feature)])))};

INSERT OR IGNORE INTO resource_categories (resource_id, category_id) VALUES
${rows(resources.flatMap((resource) => resource.categories.map((category) => [resource.id, categoryIds.get(category)])))};

PRAGMA optimize;
`;

mkdirSync(resolve("drizzle"), { recursive: true });
const migration = sql.replaceAll(";\n\n", ";\n--> statement-breakpoint\n\n");
writeFileSync(resolve("drizzle/0000_catalog_and_submissions.sql"), migration);
console.log(`Generated migration: ${resources.length} resources, ${taskId} tasks, ${featureId} features, ${categoryNames.length} categories.`);
