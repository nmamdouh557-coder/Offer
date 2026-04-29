import { Router, type IRouter, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import { CreateUserBody } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "../lib/requireAdmin";

const router: IRouter = Router();

router.get(
  "/users",
  requireAdmin,
  async (_req: Request, res: Response) => {
    const rows = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        profileImageUrl: usersTable.profileImageUrl,
        role: usersTable.role,
      })
      .from(usersTable)
      .orderBy(asc(usersTable.createdAt));

    res.json(
      rows.map((u) => ({
        id: u.id,
        email: u.email ?? u.username,
        firstName: u.firstName,
        lastName: u.lastName,
        profileImageUrl: u.profileImageUrl,
        role: u.role,
      })),
    );
  },
);

router.post(
  "/users",
  requireAdmin,
  async (req: Request, res: Response) => {
    const parsed = CreateUserBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.issues[0]?.message || "Invalid user data",
      });
      return;
    }

    const username = parsed.data.username.trim().toLowerCase();
    const role = parsed.data.role ?? "employee";
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    try {
      const [user] = await db
        .insert(usersTable)
        .values({
          username,
          passwordHash,
          firstName: parsed.data.firstName ?? null,
          lastName: parsed.data.lastName ?? null,
          email: parsed.data.email ?? null,
          role,
        })
        .returning();

      res.status(201).json({
        id: user.id,
        email: user.email ?? user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        role: user.role,
      });
    } catch (err) {
      const e = err as { code?: string; cause?: { code?: string } };
      if (e.code === "23505" || e.cause?.code === "23505") {
        res.status(409).json({ error: "Username or email already exists" });
        return;
      }
      throw err;
    }
  },
);

router.delete(
  "/users/:userId",
  requireAdmin,
  async (req: Request, res: Response) => {
    const userId = String(req.params.userId);
    if (req.user?.id === userId) {
      res.status(403).json({ error: "You cannot delete your own account" });
      return;
    }

    await db.delete(usersTable).where(eq(usersTable.id, userId));
    res.status(204).send();
  },
);

export default router;
