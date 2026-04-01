import { pgTable, text, timestamp, pgEnum, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { usersTable } from "./users";

export const policyStatusEnum = pgEnum("policy_status", [
  "DRAFT",
  "PENDING_REVIEW",
  "IN_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "ARCHIVED",
  "REJECTED",
]);

export const policyTypeEnum = pgEnum("policy_type", [
  "PRIVACY",
  "SECURITY",
  "HR",
  "ETHICS",
  "FINANCIAL",
  "COMPLIANCE",
  "OPERATIONS",
  "IT",
  "SAFETY",
  "GENERAL",
]);

export const policiesTable = pgTable("policies", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenantsTable.id),
  title: text("title").notNull(),
  type: policyTypeEnum("type").notNull(),
  status: policyStatusEnum("status").notNull().default("DRAFT"),
  department: text("department"),
  description: text("description"),
  content: text("content"),
  tags: json("tags").$type<string[]>().default([]),
  effectiveDate: timestamp("effective_date"),
  publishedAt: timestamp("published_at"),
  version: text("version").notNull().default("1.0"),
  ownerId: text("owner_id").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPolicySchema = createInsertSchema(policiesTable).omit({ createdAt: true, updatedAt: true });
export type InsertPolicy = z.infer<typeof insertPolicySchema>;
export type Policy = typeof policiesTable.$inferSelect;
