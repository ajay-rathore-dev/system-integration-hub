import { Router } from "express";
import { db } from "@workspace/db";
import { policiesTable, campaignsTable, workflowInstancesTable, usersTable, auditLogsTable } from "@workspace/db/schema";
import { eq, desc, sql, gte, inArray } from "drizzle-orm";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";

router.get("/summary", async (_req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [policies, campaigns, workflows] = await Promise.all([
    db.select().from(policiesTable).where(eq(policiesTable.tenantId, DEMO_TENANT_ID)),
    db.select().from(campaignsTable).where(eq(campaignsTable.tenantId, DEMO_TENANT_ID)),
    db.select().from(workflowInstancesTable).where(eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID)),
  ]);

  const publishedPolicies = policies.filter(p => p.status === "PUBLISHED").length;
  const pendingApprovals = workflows.filter(w => w.status === "IN_PROGRESS" || w.status === "PENDING").length;
  const activeCampaigns = campaigns.filter(c => c.status === "ACTIVE").length;

  const overdueAttestations = campaigns
    .filter(c => c.status === "ACTIVE" && new Date(c.dueDate) < now)
    .reduce((sum, c) => sum + Math.max(0, c.targetCount - c.completedCount), 0);

  const overallComplianceRate = policies.length
    ? Math.round((publishedPolicies / policies.length) * 100)
    : 0;

  const policiesThisMonth = policies.filter(p => p.createdAt >= startOfMonth).length;
  const campaignsThisMonth = campaigns.filter(c => c.createdAt >= startOfMonth).length;

  res.json({
    totalPolicies: policies.length,
    publishedPolicies,
    pendingApprovals,
    activeCampaigns,
    overdueAttestations,
    overallComplianceRate,
    policiesThisMonth,
    campaignsThisMonth,
  });
});

router.get("/activity", async (req, res) => {
  const { limit = "20" } = req.query as any;
  const limitNum = parseInt(limit);

  const logs = await db
    .select()
    .from(auditLogsTable)
    .where(eq(auditLogsTable.tenantId, DEMO_TENANT_ID))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(limitNum);

  const userIds = [...new Set(logs.filter(l => l.userId).map(l => l.userId!))];
  const users = userIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, userIds))
    : [];
  const userMap = Object.fromEntries(users.map(u => [u.id, u]));

  res.json({
    data: logs.map(l => {
      const user = l.userId ? userMap[l.userId] : null;
      const actor = user ? `${user.firstName} ${user.lastName}` : "System";
      return {
        id: l.id,
        type: l.entityType,
        actor,
        action: l.action,
        target: l.entityType,
        targetId: l.entityId,
        targetType: l.entityType,
        timestamp: l.createdAt.toISOString(),
      };
    }),
  });
});

router.get("/compliance-overview", async (_req, res) => {
  const [policies, campaigns] = await Promise.all([
    db.select().from(policiesTable).where(eq(policiesTable.tenantId, DEMO_TENANT_ID)),
    db.select().from(campaignsTable).where(eq(campaignsTable.tenantId, DEMO_TENANT_ID)),
  ]);

  const deptMap: Record<string, { total: number; published: number; completed: number; pending: number }> = {};
  for (const p of policies) {
    const dept = p.department || "General";
    if (!deptMap[dept]) deptMap[dept] = { total: 0, published: 0, completed: 0, pending: 0 };
    deptMap[dept].total++;
    if (p.status === "PUBLISHED") deptMap[dept].published++;
  }

  const typeMap: Record<string, { published: number; draft: number }> = {};
  for (const p of policies) {
    if (!typeMap[p.type]) typeMap[p.type] = { published: 0, draft: 0 };
    if (p.status === "PUBLISHED") typeMap[p.type].published++;
    else typeMap[p.type].draft++;
  }

  const byDepartment = Object.entries(deptMap).map(([department, stats]) => ({
    department,
    complianceRate: stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0,
    completedAttestations: stats.published,
    pendingAttestations: stats.total - stats.published,
  }));

  const byPolicyType = Object.entries(typeMap).map(([type, stats]) => ({
    type,
    publishedCount: stats.published,
    draftCount: stats.draft,
    complianceRate: (stats.published + stats.draft) > 0
      ? Math.round((stats.published / (stats.published + stats.draft)) * 100)
      : 0,
  }));

  res.json({ byDepartment, byPolicyType });
});

router.get("/pending-approvals", async (_req, res) => {
  const instances = await db
    .select()
    .from(workflowInstancesTable)
    .where(eq(workflowInstancesTable.tenantId, DEMO_TENANT_ID))
    .orderBy(workflowInstancesTable.dueDate)
    .limit(10);

  const policyIds = instances.map(i => i.policyId);
  const policies = policyIds.length
    ? await db.select().from(policiesTable).where(inArray(policiesTable.id, policyIds))
    : [];
  const policyMap = Object.fromEntries(policies.map(p => [p.id, p]));

  const userIds = [...new Set(instances.filter(i => i.assignedToId).map(i => i.assignedToId!))];
  const users = userIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, userIds))
    : [];
  const userMap = Object.fromEntries(users.map(u => [u.id, u]));

  res.json({
    data: instances.map(i => {
      const policy = policyMap[i.policyId] || {};
      const assignee = i.assignedToId ? userMap[i.assignedToId] : null;
      return {
        id: i.id,
        policyId: i.policyId,
        policyTitle: policy.title || "Unknown Policy",
        policyType: policy.type || "GENERAL",
        status: i.status,
        currentStep: i.currentStep,
        totalSteps: i.totalSteps,
        currentStepName: i.currentStepName,
        assignedToId: i.assignedToId || null,
        assignedToName: assignee ? `${assignee.firstName} ${assignee.lastName}` : null,
        submittedAt: i.submittedAt.toISOString(),
        dueDate: i.dueDate?.toISOString() || null,
        slaStatus: i.dueDate
          ? (new Date(i.dueDate) < new Date() ? "OVERDUE" : (new Date(i.dueDate).getTime() - Date.now()) / 86400000 < 2 ? "WARNING" : "ON_TRACK")
          : "ON_TRACK",
      };
    }),
    total: instances.length,
  });
});

export default router;
