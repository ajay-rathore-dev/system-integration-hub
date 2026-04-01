import { Router } from "express";
import { db } from "@workspace/db";
import { campaignsTable, policiesTable } from "@workspace/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import crypto from "crypto";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";
const DEMO_USER_ID = "user-co-001";

async function formatCampaign(c: any, policyMap: Record<string, any>) {
  const policy = policyMap[c.policyId] || {};
  return {
    id: c.id,
    name: c.name,
    policyId: c.policyId,
    policyTitle: policy.title || "Unknown Policy",
    attestationType: c.attestationType,
    status: c.status,
    startDate: c.startDate.toISOString(),
    dueDate: c.dueDate.toISOString(),
    targetCount: c.targetCount,
    completedCount: c.completedCount,
    completionRate: c.completionRate,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/stats", async (_req, res) => {
  const all = await db.select().from(campaignsTable).where(eq(campaignsTable.tenantId, DEMO_TENANT_ID));
  const active = all.filter(c => c.status === "ACTIVE").length;
  const completed = all.filter(c => c.status === "COMPLETED").length;
  const avgRate = all.length ? all.reduce((sum, c) => sum + c.completionRate, 0) / all.length : 0;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const completedThisMonth = all.filter(c => c.status === "COMPLETED" && c.updatedAt >= startOfMonth).length;

  const typeCounts: Record<string, number> = {};
  for (const c of all) { typeCounts[c.attestationType] = (typeCounts[c.attestationType] || 0) + 1; }

  res.json({
    totalActive: active,
    totalCompleted: completed,
    averageCompletionRate: Math.round(avgRate * 100) / 100,
    overdueAssignments: all.filter(c => c.status === "ACTIVE" && new Date(c.dueDate) < now).reduce((sum, c) => sum + Math.max(0, c.targetCount - c.completedCount), 0),
    completedThisMonth,
    byAttestationType: Object.entries(typeCounts).map(([type, count]) => ({ type, count })),
  });
});

router.get("/", async (req, res) => {
  const { status, page = "1", limit = "20" } = req.query as any;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(campaignsTable.tenantId, DEMO_TENANT_ID)];
  if (status) conditions.push(eq(campaignsTable.status, status));

  const campaigns = await db.select().from(campaignsTable).where(and(...conditions)).orderBy(desc(campaignsTable.createdAt)).limit(limitNum).offset(offset);
  const total = Number((await db.select({ count: sql<number>`count(*)` }).from(campaignsTable).where(and(...conditions)))[0].count);

  const policyIds = [...new Set(campaigns.map(c => c.policyId))];
  const policies = policyIds.length ? await db.select().from(policiesTable).where(inArray(policiesTable.id, policyIds)) : [];
  const policyMap = Object.fromEntries(policies.map(p => [p.id, p]));

  const formatted = await Promise.all(campaigns.map(c => formatCampaign(c, policyMap)));
  res.json({ data: formatted, meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } });
});

router.post("/", async (req, res) => {
  const { name, policyId, attestationType, startDate, dueDate, reminderSchedule } = req.body;
  if (!name || !policyId || !attestationType || !startDate || !dueDate) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Required fields missing" } });
    return;
  }

  const id = `camp-${crypto.randomBytes(8).toString("hex")}`;
  const [campaign] = await db.insert(campaignsTable).values({
    id,
    tenantId: DEMO_TENANT_ID,
    name,
    policyId,
    attestationType,
    status: "DRAFT",
    startDate: new Date(startDate),
    dueDate: new Date(dueDate),
    targetCount: 0,
    completedCount: 0,
    completionRate: 0,
    reminderSchedule: reminderSchedule || [7, 3, 1],
    createdById: DEMO_USER_ID,
    waves: 1,
  }).returning();

  const policy = await db.select().from(policiesTable).where(eq(policiesTable.id, policyId)).limit(1);
  res.status(201).json(await formatCampaign(campaign, { [policyId]: policy[0] }));
});

router.get("/:id", async (req, res) => {
  const campaign = await db.select().from(campaignsTable).where(and(eq(campaignsTable.id, req.params.id), eq(campaignsTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!campaign[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Campaign not found" } }); return; }

  const policy = await db.select().from(policiesTable).where(eq(policiesTable.id, campaign[0].policyId)).limit(1);
  const policyMap = { [campaign[0].policyId]: policy[0] };
  const base = await formatCampaign(campaign[0], policyMap);
  const c = campaign[0];
  res.json({
    ...base,
    pendingCount: c.targetCount - c.completedCount,
    overdueCount: c.status === "ACTIVE" && new Date(c.dueDate) < new Date() ? c.targetCount - c.completedCount : 0,
    reminderSchedule: c.reminderSchedule || [7, 3, 1],
    waves: c.waves,
  });
});

router.post("/:id/activate", async (req, res) => {
  const [updated] = await db.update(campaignsTable).set({ status: "ACTIVE", targetCount: 150, updatedAt: new Date() }).where(and(eq(campaignsTable.id, req.params.id), eq(campaignsTable.tenantId, DEMO_TENANT_ID))).returning();
  if (!updated) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Campaign not found" } }); return; }
  const policy = await db.select().from(policiesTable).where(eq(policiesTable.id, updated.policyId)).limit(1);
  res.json(await formatCampaign(updated, { [updated.policyId]: policy[0] }));
});

export default router;
