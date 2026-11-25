/**
 * POST /api/store/visit
 *   { slug }
 *
 * Tracks a visit to a store. Creates/updates a VisitCounter record.
 * Called when the store page loads.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabase();

    const body = await req.json();
    const { slug } = body;

    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });

    // Ensure VisitCounter table exists
    try {
      await db.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "VisitCounter" ("id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "date" DATE NOT NULL DEFAULT CURRENT_DATE, "count" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "VisitCounter_pkey" PRIMARY KEY ("id"))`
      );
      await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "VisitCounter_businessId_date_idx" ON "VisitCounter"("businessId", "date")`);
    } catch {}

    // Find the business
    const business = await db.business.findUnique({ where: { slug }, select: { id: true } });
    if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Increment today's visit count
    const visitId = `visit-${business.id}-${new Date().toISOString().slice(0, 10)}`;
    try {
      // Try to update existing record
      const result = await db.$executeRawUnsafe(
        `UPDATE "VisitCounter" SET "count" = "count" + 1 WHERE "id" = $1`,
        visitId
      );
      if (result === 0) {
        // No existing record — create one
        await db.$executeRawUnsafe(
          `INSERT INTO "VisitCounter" ("id", "businessId", "date", "count", "createdAt") VALUES ($1, $2, CURRENT_DATE, 1, NOW())`,
          visitId,
          business.id
        );
      }
    } catch {}

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("[visit] error:", e?.message);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

/**
 * GET /api/store/visit?slug=kevtech
 * Returns total visits for a business.
 */
export async function GET(req: NextRequest) {
  try {
    await ensureDatabase();

    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });

    const business = await db.business.findUnique({ where: { slug }, select: { id: true } });
    if (!business) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Try to ensure table exists
    try {
      await db.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "VisitCounter" ("id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "date" DATE NOT NULL DEFAULT CURRENT_DATE, "count" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "VisitCounter_pkey" PRIMARY KEY ("id"))`
      );
    } catch {}

    // Get total visits
    try {
      const result: any = await db.$queryRawUnsafe(
        `SELECT COALESCE(SUM("count"), 0) as "total" FROM "VisitCounter" WHERE "businessId" = $1`,
        business.id
      );
      const total = result?.[0]?.total || 0;

      // Get today's visits
      const todayResult: any = await db.$queryRawUnsafe(
        `SELECT COALESCE(SUM("count"), 0) as "today" FROM "VisitCounter" WHERE "businessId" = $1 AND "date" = CURRENT_DATE`,
        business.id
      );
      const today = todayResult?.[0]?.today || 0;

      // Get last 7 days
      const weekResult: any = await db.$queryRawUnsafe(
        `SELECT COALESCE(SUM("count"), 0) as "week" FROM "VisitCounter" WHERE "businessId" = $1 AND "date" >= CURRENT_DATE - INTERVAL '7 days'`,
        business.id
      );
      const week = weekResult?.[0]?.week || 0;

      return NextResponse.json({ total: Number(total), today: Number(today), week: Number(week) });
    } catch {
      return NextResponse.json({ total: 0, today: 0, week: 0 });
    }
  } catch (e: any) {
    console.error("[visit GET] error:", e?.message);
    return NextResponse.json({ total: 0, today: 0, week: 0 });
  }
}
