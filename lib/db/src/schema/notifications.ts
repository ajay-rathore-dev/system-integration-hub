import { pgTable, text, timestamp, pgEnum, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { usersTable } from "./users";

export const notificationTypeEnum = pgEnum("notification_type", [
  "WORKFLOW_ASSIGNMENT",
  "WORKFLOW_APPROVED",
  "WORKFLOW_REJECTED",
  "COMMENT_MENTION",
  "ATTESTATION_REQUIRED",
  "ATTESTATION_REMINDER",
  "TASK_ASSIGNED",
  "POLICY_PUBLISHED",
  "EXCEPTION_STATUS",
  "CAMPAIGN_LAUNCHED",
]);

export const notificationsTable = pgTable("notifications", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenantsTable.id),
  userId: text("user_id").notNull().references(() => usersTable.id),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ createdAt: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notificationsTable.$inferSelect;
