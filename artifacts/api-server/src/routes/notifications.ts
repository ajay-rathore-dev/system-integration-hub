import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

const router = Router();
const DEMO_TENANT_ID = "tenant-demo-001";
const DEMO_USER_ID = "user-co-001";

function formatNotification(n: any) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    isRead: n.isRead,
    entityType: n.entityType,
    entityId: n.entityId,
    createdAt: n.createdAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const { page = "1", limit = "20", isRead } = req.query as any;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [
    eq(notificationsTable.tenantId, DEMO_TENANT_ID),
    eq(notificationsTable.userId, DEMO_USER_ID),
  ];
  if (isRead !== undefined) conditions.push(eq(notificationsTable.isRead, isRead === "true"));

  const where = and(...conditions);
  const notifications = await db.select().from(notificationsTable).where(where).orderBy(desc(notificationsTable.createdAt)).limit(limitNum).offset(offset);
  const total = Number((await db.select({ count: sql<number>`count(*)` }).from(notificationsTable).where(where))[0].count);
  const unreadCount = Number((await db.select({ count: sql<number>`count(*)` }).from(notificationsTable).where(and(eq(notificationsTable.tenantId, DEMO_TENANT_ID), eq(notificationsTable.userId, DEMO_USER_ID), eq(notificationsTable.isRead, false))))[0].count);

  res.json({
    data: notifications.map(formatNotification),
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), unreadCount },
  });
});

router.post("/:id/read", async (req, res) => {
  const [updated] = await db.update(notificationsTable).set({ isRead: true }).where(and(eq(notificationsTable.id, req.params.id), eq(notificationsTable.userId, DEMO_USER_ID))).returning();
  if (!updated) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Notification not found" } }); return; }
  res.json(formatNotification(updated));
});

router.post("/mark-all-read", async (_req, res) => {
  await db.update(notificationsTable).set({ isRead: true }).where(and(eq(notificationsTable.tenantId, DEMO_TENANT_ID), eq(notificationsTable.userId, DEMO_USER_ID)));
  res.status(204).send();
});

export default router;
