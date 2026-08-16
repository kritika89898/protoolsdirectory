import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const resources = sqliteTable("resources", {
  id: integer("id").primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  officialUrl: text("official_url").notNull(),
  canonicalDomain: text("canonical_domain").notNull(),
  resourceType: text("resource_type").notNull(),
  isAi: integer("is_ai", { mode: "boolean" }).notNull().default(false),
  primaryTask: text("primary_task").notNull(),
  summary: text("summary").notNull(),
  pricing: text("pricing").notNull().default("unknown"),
  loginRequired: integer("login_required", { mode: "boolean" }),
  installationRequired: integer("installation_required", { mode: "boolean" }),
  verificationStatus: text("verification_status").notNull(),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("idx_resources_slug").on(table.slug),
  uniqueIndex("idx_resources_official_url").on(table.officialUrl),
]);

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  resourceId: integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  searchPhrase: text("search_phrase").notNull(),
}, (table) => [index("idx_tasks_resource_id").on(table.resourceId)]);

export const features = sqliteTable("features", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  resourceId: integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  feature: text("feature").notNull(),
}, (table) => [index("idx_features_resource_id").on(table.resourceId)]);

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
}, (table) => [uniqueIndex("idx_categories_slug").on(table.slug)]);

export const resourceCategories = sqliteTable("resource_categories", {
  resourceId: integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
}, (table) => [primaryKey({ columns: [table.resourceId, table.categoryId] })]);

export const submissions = sqliteTable("submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  officialUrl: text("official_url").notNull(),
  submitterName: text("submitter_name").notNull(),
  submitterEmail: text("submitter_email").notNull(),
  relationship: text("relationship").notNull(),
  primaryTask: text("primary_task").notNull(),
  notes: text("notes").notNull().default(""),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  reviewedAt: text("reviewed_at"),
  reviewedByEmail: text("reviewed_by_email"),
}, (table) => [index("idx_submissions_status_created_at").on(table.status, table.createdAt)]);
