import { Router } from "express";
import { db } from "@workspace/db";
import { workflowTemplatesTable, workflowInstancesTable, policiesTable, usersTable } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import crypto from "crypto";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";

function slaStatus(dueDate: Date | null): string {
  if (!dueDate) return "ON_TRACK";
  const now = new Date();
  const diffMs = dueDate.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "OVERDUE";
  if (diffDays < 2) return "WARNING";
  return "ON_TRACK";
}

router.get("/", async (_req, res) => {
  const templates = await db.select().from(workflowTemplatesTable).where(eq(workflowTemplatesTable.tenantId, DEMO_TENANT_ID)).orderBy(desc(workflowTemplatesTable.createdAt));
  const instanceCounts = await db.select({ templateId: workflowInstancesTable.templateId, count: sql<number>`count(*)` }).from(workflowInstancesTable).where(and(eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID), eq(workflowInstancesTable.status, "IN_PROGRESS"))).groupBy(workflowInstancesTable.templateId);
  const countMap = Object.fromEntries(instanceCounts.map(r => [r.templateId, Number(r.count)]));

  res.json({
    data: templates.map(t => ({
      id: t.id,
      name: t.name,
      description: t.description,
      steps: (t.steps as any[]).length,
      createdAt: t.createdAt.toISOString(),
      isDefault: t.isDefault,
      activeInstances: countMap[t.id] || 0,
    })),
  });
});

router.post("/", async (req, res) => {
  const { name, description, isDefault } = req.body;
  if (!name) { res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Name is required" } }); return; }

  const id = `wft-${crypto.randomBytes(8).toString("hex")}`;
  const [template] = await db.insert(workflowTemplatesTable).values({
    id,
    tenantId: DEMO_TENANT_ID,
    name,
    description: description || null,
    steps: [{ order: 1, name: "Review", type: "sequential", requiredApprovals: 1, timeoutDays: 7 }],
    isDefault: isDefault || false,
  }).returning();

  res.status(201).json({
    id: template.id,
    name: template.name,
    description: template.description,
    steps: 1,
    createdAt: template.createdAt.toISOString(),
    isDefault: template.isDefault,
    activeInstances: 0,
  });
});

router.get("/:id", async (req, res) => {
  const template = await db.select().from(workflowTemplatesTable).where(and(eq(workflowTemplatesTable.id, req.params.id), eq(workflowTemplatesTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!template[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Workflow not found" } }); return; }
  const t = template[0];
  res.json({ id: t.id, name: t.name, description: t.description, steps: (t.steps as any[]).length, createdAt: t.createdAt.toISOString(), isDefault: t.isDefault, activeInstances: 0 });
});

export default router;
