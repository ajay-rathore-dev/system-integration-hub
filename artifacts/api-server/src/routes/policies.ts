import { Router } from "express";
import { db } from "@workspace/db";
import { policiesTable, usersTable } from "@workspace/db/schema";
import { eq, and, like, sql, desc, inArray } from "drizzle-orm";
import crypto from "crypto";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";
const DEMO_USER_ID = "user-co-001";

function withOwner(policy: any, ownerMap: Record<string, any>) {
  const owner = ownerMap[policy.ownerId] || { firstName: "Unknown", lastName: "User" };
  return {
    id: policy.id,
    title: policy.title,
    type: policy.type,
    status: policy.status,
    department: policy.department,
    tags: policy.tags || [],
    description: policy.description,
    effectiveDate: policy.effectiveDate?.toISOString() || null,
    publishedAt: policy.publishedAt?.toISOString() || null,
    createdAt: policy.createdAt.toISOString(),
    updatedAt: policy.updatedAt.toISOString(),
    ownerId: policy.ownerId,
    ownerName: `${owner.firstName} ${owner.lastName}`,
    version: policy.version,
  };
}

router.get("/stats", async (_req, res) => {
  const allPolicies = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.tenantId, DEMO_TENANT_ID));

  const counts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};

  for (const p of allPolicies) {
    counts[p.status] = (counts[p.status] || 0) + 1;
    typeCounts[p.type] = (typeCounts[p.type] || 0) + 1;
  }

  res.json({
    total: allPolicies.length,
    draft: counts["DRAFT"] || 0,
    pendingReview: counts["PENDING_REVIEW"] || 0,
    inReview: counts["IN_REVIEW"] || 0,
    approved: counts["APPROVED"] || 0,
    published: counts["PUBLISHED"] || 0,
    archived: counts["ARCHIVED"] || 0,
    byType: Object.entries(typeCounts).map(([type, count]) => ({ type, count })),
  });
});

router.get("/", async (req, res) => {
  const { page = "1", limit = "20", status, type, search, department } = req.query as any;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(policiesTable.tenantId, DEMO_TENANT_ID)];
  if (status) conditions.push(eq(policiesTable.status, status));
  if (type) conditions.push(eq(policiesTable.type, type));
  if (department) conditions.push(eq(policiesTable.department, department));
  if (search) conditions.push(like(policiesTable.title, `%${search}%`));

  const where = and(...conditions);
  const allPolicies = await db.select().from(policiesTable).where(where).orderBy(desc(policiesTable.updatedAt)).limit(limitNum).offset(offset);
  const totalResult = await db.select({ count: sql<number>`count(*)` }).from(policiesTable).where(where);
  const total = Number(totalResult[0].count);

  const ownerIds = [...new Set(allPolicies.map(p => p.ownerId))];
  const owners = ownerIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, ownerIds))
    : [];
  const ownerMap = Object.fromEntries(owners.map(o => [o.id, o]));

  res.json({
    data: allPolicies.map(p => withOwner(p, ownerMap)),
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
});

router.post("/", async (req, res) => {
  const { title, type, department, tags, description, content, effectiveDate } = req.body;
  if (!title || !type) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Title and type are required" } });
    return;
  }

  const id = `pol-${crypto.randomBytes(8).toString("hex")}`;
  const [policy] = await db.insert(policiesTable).values({
    id,
    tenantId: DEMO_TENANT_ID,
    title,
    type,
    department: department || null,
    tags: tags || [],
    description: description || null,
    content: content || null,
    effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
    ownerId: DEMO_USER_ID,
    status: "DRAFT",
    version: "1.0",
  }).returning();

  const owner = await db.select().from(usersTable).where(eq(usersTable.id, DEMO_USER_ID)).limit(1);
  res.status(201).json(withOwner(policy, { [DEMO_USER_ID]: owner[0] }));
});

router.get("/:id", async (req, res) => {
  const policy = await db.select().from(policiesTable).where(and(eq(policiesTable.id, req.params.id), eq(policiesTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!policy[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Policy not found" } }); return; }

  const owner = await db.select().from(usersTable).where(eq(usersTable.id, policy[0].ownerId)).limit(1);
  const ownerMap = { [policy[0].ownerId]: owner[0] };

  res.json({
    ...withOwner(policy[0], ownerMap),
    content: policy[0].content,
    workflowInstanceId: null,
    activeWorkflowStep: null,
    relatedPolicies: [],
  });
});

router.patch("/:id", async (req, res) => {
  const policy = await db.select().from(policiesTable).where(and(eq(policiesTable.id, req.params.id), eq(policiesTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!policy[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Policy not found" } }); return; }

  const { title, type, department, tags, description, content, effectiveDate } = req.body;
  const updates: any = { updatedAt: new Date() };
  if (title !== undefined) updates.title = title;
  if (type !== undefined) updates.type = type;
  if (department !== undefined) updates.department = department;
  if (tags !== undefined) updates.tags = tags;
  if (description !== undefined) updates.description = description;
  if (content !== undefined) updates.content = content;
  if (effectiveDate !== undefined) updates.effectiveDate = effectiveDate ? new Date(effectiveDate) : null;

  const [updated] = await db.update(policiesTable).set(updates).where(eq(policiesTable.id, req.params.id)).returning();
  const owner = await db.select().from(usersTable).where(eq(usersTable.id, updated.ownerId)).limit(1);
  res.json(withOwner(updated, { [updated.ownerId]: owner[0] }));
});

router.post("/:id/submit", async (req, res) => {
  const [updated] = await db.update(policiesTable).set({ status: "PENDING_REVIEW", updatedAt: new Date() }).where(and(eq(policiesTable.id, req.params.id), eq(policiesTable.tenantId, DEMO_TENANT_ID))).returning();
  if (!updated) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Policy not found" } }); return; }
  const owner = await db.select().from(usersTable).where(eq(usersTable.id, updated.ownerId)).limit(1);
  res.json(withOwner(updated, { [updated.ownerId]: owner[0] }));
});

router.post("/:id/publish", async (req, res) => {
  const [updated] = await db.update(policiesTable).set({ status: "PUBLISHED", publishedAt: new Date(), updatedAt: new Date() }).where(and(eq(policiesTable.id, req.params.id), eq(policiesTable.tenantId, DEMO_TENANT_ID))).returning();
  if (!updated) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Policy not found" } }); return; }
  const owner = await db.select().from(usersTable).where(eq(usersTable.id, updated.ownerId)).limit(1);
  res.json(withOwner(updated, { [updated.ownerId]: owner[0] }));
});

router.post("/:id/archive", async (req, res) => {
  const [updated] = await db.update(policiesTable).set({ status: "ARCHIVED", updatedAt: new Date() }).where(and(eq(policiesTable.id, req.params.id), eq(policiesTable.tenantId, DEMO_TENANT_ID))).returning();
  if (!updated) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Policy not found" } }); return; }
  const owner = await db.select().from(usersTable).where(eq(usersTable.id, updated.ownerId)).limit(1);
  res.json(withOwner(updated, { [updated.ownerId]: owner[0] }));
});

export default router;
