import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

const DEMO_TENANT_ID = "tenant-demo-001";
const DEMO_USER_ID = "user-co-001";

router.get("/me", async (req, res) => {
  const user = await db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.id, DEMO_USER_ID), eq(usersTable.tenantId, DEMO_TENANT_ID)))
    .limit(1);

  if (!user[0]) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Not authenticated" } });
    return;
  }

  const u = user[0];
  res.json({
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    tenantId: u.tenantId,
    department: u.department,
    avatarUrl: u.avatarUrl,
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Email and password required" } });
    return;
  }

  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user[0] || password !== "demo123") {
    res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
    return;
  }

  await db.update(usersTable).set({ lastLoginAt: new Date() }).where(eq(usersTable.id, user[0].id));

  const u = user[0];
  res.json({
    accessToken: `demo-token-${crypto.randomBytes(16).toString("hex")}`,
    user: {
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      tenantId: u.tenantId,
      department: u.department,
      avatarUrl: u.avatarUrl,
    },
  });
});

router.post("/logout", (_req, res) => {
  res.status(204).send();
});

export default router;
