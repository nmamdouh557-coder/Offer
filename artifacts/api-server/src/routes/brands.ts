import { Router, type IRouter, type Request, type Response } from "express";
import { ListBrandsResponse } from "@workspace/api-zod";
import { db, brandsTable } from "@workspace/db";
import { asc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/brands", async (_req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(brandsTable)
    .orderBy(asc(brandsTable.id));

  res.json(ListBrandsResponse.parse(rows));
});

export default router;
