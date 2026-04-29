import { Router, type IRouter, type Request, type Response } from "express";
import {
  CreateOfferBody,
  GetOfferParams,
  GetOfferResponse,
  GetOffersByBrandResponse,
  GetOffersSummaryResponse,
  ListOffersQueryParams,
  ListOffersResponse,
  UpdateOfferBody,
  UpdateOfferParams,
  UpdateOfferResponse,
} from "@workspace/api-zod";
import { db, brandsTable, offersTable } from "@workspace/db";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/requireAdmin";

const router: IRouter = Router();

function serializeOffer(row: {
  offer: typeof offersTable.$inferSelect;
  brand: typeof brandsTable.$inferSelect;
}) {
  const o = row.offer;
  const b = row.brand;
  return {
    id: o.id,
    brandId: o.brandId,
    brand: { id: b.id, name: b.name, slug: b.slug },
    title: o.title,
    description: o.description ?? "",
    discountValue: Number(o.discountValue),
    discountType: o.discountType === "amount" ? "amount" : "percentage",
    startDate: o.startDate,
    endDate: o.endDate,
    imageUrl: o.imageUrl,
    createdAt: o.createdAt.toISOString(),
  };
}

router.get("/offers", async (req: Request, res: Response) => {
  const parsed = ListOffersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }

  const { brandId } = parsed.data;
  const where = brandId ? eq(offersTable.brandId, brandId) : undefined;

  const rows = await db
    .select({ offer: offersTable, brand: brandsTable })
    .from(offersTable)
    .innerJoin(brandsTable, eq(offersTable.brandId, brandsTable.id))
    .where(where)
    .orderBy(desc(offersTable.startDate), desc(offersTable.id));

  res.json(ListOffersResponse.parse(rows.map(serializeOffer)));
});

router.get("/offers/stats/summary", async (_req: Request, res: Response) => {
  const today = new Date().toISOString().slice(0, 10);

  const [stats] = await db
    .select({
      totalOffers: sql<number>`count(*)::int`,
      activeOffers: sql<number>`count(*) filter (where ${offersTable.startDate} <= ${today} and ${offersTable.endDate} >= ${today})::int`,
      upcomingOffers: sql<number>`count(*) filter (where ${offersTable.startDate} > ${today})::int`,
      expiredOffers: sql<number>`count(*) filter (where ${offersTable.endDate} < ${today})::int`,
    })
    .from(offersTable);

  const [brandsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(brandsTable);

  res.json(
    GetOffersSummaryResponse.parse({
      totalOffers: Number(stats?.totalOffers ?? 0),
      activeOffers: Number(stats?.activeOffers ?? 0),
      upcomingOffers: Number(stats?.upcomingOffers ?? 0),
      expiredOffers: Number(stats?.expiredOffers ?? 0),
      totalBrands: Number(brandsCount?.count ?? 0),
    }),
  );
});

router.get("/offers/stats/by-brand", async (_req: Request, res: Response) => {
  const today = new Date().toISOString().slice(0, 10);

  const rows = await db
    .select({
      brandId: brandsTable.id,
      brandName: brandsTable.name,
      brandSlug: brandsTable.slug,
      count: sql<number>`count(${offersTable.id})::int`,
      activeCount: sql<number>`count(${offersTable.id}) filter (where ${offersTable.startDate} <= ${today} and ${offersTable.endDate} >= ${today})::int`,
    })
    .from(brandsTable)
    .leftJoin(offersTable, eq(offersTable.brandId, brandsTable.id))
    .groupBy(brandsTable.id, brandsTable.name, brandsTable.slug)
    .orderBy(asc(brandsTable.id));

  res.json(
    GetOffersByBrandResponse.parse(
      rows.map((r) => ({
        brandId: r.brandId,
        brandName: r.brandName,
        brandSlug: r.brandSlug,
        count: Number(r.count),
        activeCount: Number(r.activeCount),
      })),
    ),
  );
});

router.get("/offers/:offerId", async (req: Request, res: Response) => {
  const parsed = GetOfferParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid offer id" });
    return;
  }
  const { offerId } = parsed.data;

  const [row] = await db
    .select({ offer: offersTable, brand: brandsTable })
    .from(offersTable)
    .innerJoin(brandsTable, eq(offersTable.brandId, brandsTable.id))
    .where(eq(offersTable.id, offerId));

  if (!row) {
    res.status(404).json({ error: "Offer not found" });
    return;
  }

  res.json(GetOfferResponse.parse(serializeOffer(row)));
});

router.post("/offers", requireAdmin, async (req: Request, res: Response) => {
  const parsed = CreateOfferBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid offer payload" });
    return;
  }
  const data = parsed.data;

  // Validate brand exists
  const [brand] = await db
    .select()
    .from(brandsTable)
    .where(eq(brandsTable.id, data.brandId));
  if (!brand) {
    res.status(400).json({ error: "Brand not found" });
    return;
  }

  const [inserted] = await db
    .insert(offersTable)
    .values({
      brandId: data.brandId,
      title: data.title,
      description: data.description,
      discountValue: String(data.discountValue),
      discountType: data.discountType,
      startDate: data.startDate.toISOString().slice(0, 10),
      endDate: data.endDate.toISOString().slice(0, 10),
      imageUrl: data.imageUrl ?? null,
    })
    .returning();

  res
    .status(201)
    .json(GetOfferResponse.parse(serializeOffer({ offer: inserted, brand })));
});

router.patch(
  "/offers/:offerId",
  requireAdmin,
  async (req: Request, res: Response) => {
    const paramsParsed = UpdateOfferParams.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({ error: "Invalid offer id" });
      return;
    }
    const { offerId } = paramsParsed.data;

    const bodyParsed = UpdateOfferBody.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({ error: "Invalid offer payload" });
      return;
    }
    const data = bodyParsed.data;

    if (data.brandId !== undefined) {
      const [brand] = await db
        .select()
        .from(brandsTable)
        .where(eq(brandsTable.id, data.brandId));
      if (!brand) {
        res.status(400).json({ error: "Brand not found" });
        return;
      }
    }

    const updates: Partial<typeof offersTable.$inferInsert> = {};
    if (data.brandId !== undefined) updates.brandId = data.brandId;
    if (data.title !== undefined) updates.title = data.title;
    if (data.description !== undefined) updates.description = data.description;
    if (data.discountValue !== undefined)
      updates.discountValue = String(data.discountValue);
    if (data.discountType !== undefined)
      updates.discountType = data.discountType;
    if (data.startDate !== undefined)
      updates.startDate = data.startDate.toISOString().slice(0, 10);
    if (data.endDate !== undefined)
      updates.endDate = data.endDate.toISOString().slice(0, 10);
    if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;

    const [updated] = await db
      .update(offersTable)
      .set(updates)
      .where(eq(offersTable.id, offerId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Offer not found" });
      return;
    }

    const [brand] = await db
      .select()
      .from(brandsTable)
      .where(eq(brandsTable.id, updated.brandId));

    res.json(
      UpdateOfferResponse.parse(
        serializeOffer({ offer: updated, brand: brand! }),
      ),
    );
  },
);

router.delete(
  "/offers/:offerId",
  requireAdmin,
  async (req: Request, res: Response) => {
    const parsed = UpdateOfferParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid offer id" });
      return;
    }
    const { offerId } = parsed.data;

    const result = await db
      .delete(offersTable)
      .where(eq(offersTable.id, offerId))
      .returning({ id: offersTable.id });

    if (result.length === 0) {
      res.status(404).json({ error: "Offer not found" });
      return;
    }

    res.status(204).end();
  },
);

// Avoid unused import warning when only used in conditional
void and;

export default router;
