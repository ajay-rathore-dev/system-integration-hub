import { pgTable, text, timestamp, pgEnum, json, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { usersTable } from "./users";
import { policiesTable } from "./policies";

export const workflowInstanceStatusEnum = pgEnum("workflow_instance_status", [
  "PENDING",
  "IN_PROGRESS",
  "REVISION_REQUESTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export const workflowTemplatesTable = pgTable("workflow_templates", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenantsTable.id),
  name: text("name").notNull(),
  description: text("description"),
  steps: json("steps").$type<object[]>().notNull().default([]),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const workflowInstancesTable = pgTable("workflow_instances", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenantsTable.id),
  policyId: text("policy_id").notNull().references(() => policiesTable.id),
  templateId: text("template_id").references(() => workflowTemplatesTable.id),
  status: workflowInstanceStatusEnum("status").notNull().default("PENDING"),
  currentStep: integer("current_step").notNull().default(1),
  totalSteps: integer("total_steps").notNull().default(1),
  currentStepName: text("current_step_name").notNull().default("Review"),
  assignedToId: text("assigned_to_id").references(() => usersTable.id),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWorkflowTemplateSchema = createInsertSchema(workflowTemplatesTable).omit({ createdAt: true, updatedAt: true });
export type InsertWorkflowTemplate = z.infer<typeof insertWorkflowTemplateSchema>;
export type WorkflowTemplate = typeof workflowTemplatesTable.$inferSelect;

export const insertWorkflowInstanceSchema = createInsertSchema(workflowInstancesTable).omit({ createdAt: true, updatedAt: true });
export type InsertWorkflowInstance = z.infer<typeof insertWorkflowInstanceSchema>;
export type WorkflowInstance = typeof workflowInstancesTable.$inferSelect;
