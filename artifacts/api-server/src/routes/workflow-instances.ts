import { Router } from "express";
import { db } from "@workspace/db";
import { workflowInstancesTable, policiesTable, usersTable } from "@workspace/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";

function slaStatus(dueDate: Date | null): string {
  if (!dueDate) return "ON_TRACK";
  const diffDays = (dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "OVERDUE";
  if (diffDays < 2) return "WARNING";
  return "ON_TRACK";
}

async function formatInstance(inst: any, policyMap: Record<string, any>, userMap: Record<string, any>) {
  const policy = policyMap[inst.policyId] || {};
  const assignee = inst.assignedToId ? userMap[inst.assignedToId] : null;
  return {
    id: inst.id,
    policyId: inst.policyId,
    policyTitle: policy.title || "Unknown Policy",
    policyType: policy.type || "GENERAL",
    status: inst.status,
    currentStep: inst.currentStep,
    totalSteps: inst.totalSteps,
    currentStepName: inst.currentStepName,
    assignedToId: inst.assignedToId || null,
    assignedToName: assignee ? `${assignee.firstName} ${assignee.lastName}` : null,
    submittedAt: inst.submittedAt.toISOString(),
    dueDate: inst.dueDate?.toISOString() || null,
    slaStatus: slaStatus(inst.dueDate),
  };
}

router.get("/", async (req, res) => {
  const { status, assignedToMe, page = "1", limit = "20" } = req.query as any;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID)];
  if (status) conditions.push(eq(workflowInstancesTable.status, status));

  const instances = await db.select().from(workflowInstancesTable).where(and(...conditions)).orderBy(desc(workflowInstancesTable.updatedAt)).limit(limitNum).offset(offset);
  const total = Number((await db.select({ count: sql<number>`count(*)` }).from(workflowInstancesTable).where(and(...conditions)))[0].count);

  const policyIds = [...new Set(instances.map(i => i.policyId))];
  const userIds = [...new Set(instances.filter(i => i.assignedToId).map(i => i.assignedToId!))];

  const policies = policyIds.length ? await db.select().from(policiesTable).where(inArray(policiesTable.id, policyIds)) : [];
  const users = userIds.length ? await db.select().from(usersTable).where(inArray(usersTable.id, userIds)) : [];

  const policyMap = Object.fromEntries(policies.map(p => [p.id, p]));
  const userMap = Object.fromEntries(users.map(u => [u.id, u]));

  const formatted = await Promise.all(instances.map(i => formatInstance(i, policyMap, userMap)));

  res.json({ data: formatted, meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } });
});

router.post("/:id/approve", async (req, res) => {
  const inst = await db.select().from(workflowInstancesTable).where(and(eq(workflowInstancesTable.id, req.params.id), eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!inst[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Workflow instance not found" } }); return; }

  const instance = inst[0];
  let newStatus = instance.status;
  let newStep = instance.currentStep;

  if (instance.currentStep >= instance.totalSteps) {
    newStatus = "APPROVED";
    await db.update(policiesTable).set({ status: "APPROVED", updatedAt: new Date() }).where(eq(policiesTable.id, instance.policyId));
  } else {
    newStep = instance.currentStep + 1;
  }

  const [updated] = await db.update(workflowInstancesTable).set({ status: newStatus as any, currentStep: newStep, updatedAt: new Date(), completedAt: newStatus === "APPROVED" ? new Date() : null }).where(eq(workflowInstancesTable.id, req.params.id)).returning();

  const policy = await db.select().from(policiesTable).where(eq(policiesTable.id, instance.policyId)).limit(1);
  res.json(await formatInstance(updated, { [instance.policyId]: policy[0] }, {}));
});

router.post("/:id/reject", async (req, res) => {
  const inst = await db.select().from(workflowInstancesTable).where(and(eq(workflowInstancesTable.id, req.params.id), eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!inst[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Workflow instance not found" } }); return; }

  const [updated] = await db.update(workflowInstancesTable).set({ status: "REJECTED", updatedAt: new Date(), completedAt: new Date() }).where(eq(workflowInstancesTable.id, req.params.id)).returning();
  await db.update(policiesTable).set({ status: "REJECTED", updatedAt: new Date() }).where(eq(policiesTable.id, inst[0].policyId));

  const policy = await db.select().from(policiesTable).where(eq(policiesTable.id, inst[0].policyId)).limit(1);
  res.json(await formatInstance(updated, { [inst[0].policyId]: policy[0] }, {}));
});

export default router;
