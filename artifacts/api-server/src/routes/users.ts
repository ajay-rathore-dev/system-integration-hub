import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, and, like, sql, desc } from "drizzle-orm";
import crypto from "crypto";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";

function formatUser(u: any) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    status: u.status,
    department: u.department,
    avatarUrl: u.avatarUrl,
    lastLoginAt: u.lastLoginAt?.toISOString() || null,
    createdAt: u.createdAt.toISOString(),
  };
}

router.get("/stats", async (_req, res) => {
  const all = await db.select().from(usersTable).where(eq(usersTable.tenantId, DEMO_TENANT_ID));
  const roleCounts: Record<string, number> = {};
  const deptCounts: Record<string, number> = {};
  for (const u of all) {
    roleCounts[u.role] = (roleCounts[u.role] || 0) + 1;
    if (u.department) deptCounts[u.department] = (deptCounts[u.department] || 0) + 1;
  }
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentLogins = all.filter(u => u.lastLoginAt && u.lastLoginAt >= thirtyDaysAgo).length;

  res.json({
    total: all.length,
    active: all.filter(u => u.status === "ACTIVE").length,
    inactive: all.filter(u => u.status === "INACTIVE").length,
    pending: all.filter(u => u.status === "PENDING").length,
    suspended: all.filter(u => u.status === "SUSPENDED").length,
    recentLogins,
    byRole: Object.entries(roleCounts).map(([role, count]) => ({ role, count })),
    byDepartment: Object.entries(deptCounts).map(([department, count]) => ({ department, count })),
  });
});

router.get("/", async (req, res) => {
  const { page = "1", limit = "20", status, role, search, department } = req.query as any;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(usersTable.tenantId, DEMO_TENANT_ID)];
  if (status) conditions.push(eq(usersTable.status, status));
  if (role) conditions.push(eq(usersTable.role, role));
  if (department) conditions.push(eq(usersTable.department, department));
  if (search) conditions.push(like(usersTable.email, `%${search}%`));

  const where = and(...conditions);
  const users = await db.select().from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(limitNum).offset(offset);
  const total = Number((await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(where))[0].count);

  res.json({ data: users.map(formatUser), meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } });
});

router.post("/", async (req, res) => {
  const { email, firstName, lastName, role, department, status } = req.body;
  if (!email || !firstName || !lastName) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Email, firstName, and lastName are required" } });
    return;
  }

  const existing = await db.select().from(usersTable).where(and(eq(usersTable.email, email), eq(usersTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (existing[0]) { res.status(409).json({ error: { code: "CONFLICT", message: "User with this email already exists" } }); return; }

  const id = `user-${crypto.randomBytes(8).toString("hex")}`;
  const [user] = await db.insert(usersTable).values({
    id,
    tenantId: DEMO_TENANT_ID,
    email,
    firstName,
    lastName,
    role: role || "EMPLOYEE",
    status: status || "ACTIVE",
    department: department || null,
  }).returning();

  res.status(201).json(formatUser(user));
});

router.get("/:id", async (req, res) => {
  const user = await db.select().from(usersTable).where(and(eq(usersTable.id, req.params.id), eq(usersTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!user[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } }); return; }
  res.json(formatUser(user[0]));
});

router.patch("/:id", async (req, res) => {
  const user = await db.select().from(usersTable).where(and(eq(usersTable.id, req.params.id), eq(usersTable.tenantId, DEMO_TENANT_ID))).limit(1);
  if (!user[0]) { res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found" } }); return; }

  const { firstName, lastName, role, department, status } = req.body;
  const updates: any = { updatedAt: new Date() };
  if (firstName !== undefined) updates.firstName = firstName;
  if (lastName !== undefined) updates.lastName = lastName;
  if (role !== undefined) updates.role = role;
  if (department !== undefined) updates.department = department;
  if (status !== undefined) updates.status = status;

  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, req.params.id)).returning();
  res.json(formatUser(updated));
});

export default router;
