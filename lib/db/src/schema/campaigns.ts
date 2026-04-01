import { pgTable, text, timestamp, pgEnum, json, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { usersTable } from "./users";
import { policiesTable } from "./policies";

export const campaignStatusEnum = pgEnum("campaign_status", [
  "DRAFT",
  "ACTIVE",
  "COMPLETED",
  "CANCELLED",
]);

export const attestationTypeEnum = pgEnum("attestation_type", [
  "CHECKBOX",
  "SIGNATURE",
  "QUIZ",
]);

export const campaignsTable = pgTable("campaigns", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenantsTable.id),
  name: text("name").notNull(),
  policyId: text("policy_id").notNull().references(() => policiesTable.id),
  attestationType: attestationTypeEnum("attestation_type").notNull().default("CHECKBOX"),
  status: campaignStatusEnum("status").notNull().default("DRAFT"),
  startDate: timestamp("start_date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  targetCount: integer("target_count").notNull().default(0),
  completedCount: integer("completed_count").notNull().default(0),
  completionRate: real("completion_rate").notNull().default(0),
  reminderSchedule: json("reminder_schedule").$type<number[]>().default([7, 3, 1]),
  waves: integer("waves").notNull().default(1),
  createdById: text("created_by_id").references(() => usersTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCampaignSchema = createInsertSchema(campaignsTable).omit({ createdAt: true, updatedAt: true });
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaignsTable.$inferSelect;
