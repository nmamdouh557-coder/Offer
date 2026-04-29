import { Router, type IRouter, type Request, type Response } from "express";
import { GetMeResponse } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/me", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.json(GetMeResponse.parse({ user: null }));
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user.id));

  if (!user) {
    res.json(GetMeResponse.parse({ user: null }));
    return;
  }

  res.json(
    GetMeResponse.parse({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        role: user.role === "admin" ? "admin" : "employee",
      },
    }),
  );
});

export default router;
