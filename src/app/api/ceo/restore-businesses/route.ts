/**
 * POST /api/ceo/restore-businesses
 *   { username, password }
 *
 * One-time restoration — recreates the 6 real test-signup business records
 * that were accidentally wiped by the "Wipe ALL" button. The underlying
 * data (orders, customers, conversations, products) is gone permanently,
 * but the business account records themselves (name, slug, sector, agent,
 * trial status) can be restored so they show on the dashboard again.
 *
 * Also cleans up orphan subscriptions (subs whose businessId no longer exists)
 * to clear the phantom GHS 2,200 in totalRevenue.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RESTORE_BUSINESSES = [
  {
    name: "FirstLeaf", slug: "firstleaf",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: null,
    agentName: "A.R.E.S.",
    createdAt: new Date("2026-10-01T13:11:26.796Z"),
    trialEndsAt: new Date("2026-10-08T13:11:30.948Z"), // expired
    expired: true,
  },
  {
    name: "Abanga", slug: "abanga",
    type: "AUTOMOTIVE", sectorCategory: "AUTOMOTIVE", sectorSubtype: null,
    agentName: "P boye",
    createdAt: new Date("2026-10-18T01:53:58.554Z"),
    trialEndsAt: new Date("2026-11-01T01:54:02.070Z"), // expired
    expired: true,
  },
  {
    name: "Rosnette perfumery", slug: "rosnette-perfumery",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: null,
    agentName: "ChattBiz",
    createdAt: new Date("2026-11-06T10:42:00.789Z"),
    trialEndsAt: new Date("2026-11-20T10:42:06.145Z"), // expired
    expired: true,
  },
  {
    name: "Upper east navrongo", slug: "upper-east-navrongo",
    type: "RETAIL", sectorCategory: null, sectorSubtype: null,
    agentName: "ChattBiz",
    createdAt: new Date("2026-11-16T22:15:39.016Z"),
    trialEndsAt: new Date("2026-11-30T22:15:47.187Z"), // expired
    expired: true,
  },
  {
    name: "Dalaba Arts and Prints", slug: "dalaba-arts-and-prints",
    type: "SERVICE", sectorCategory: "SERVICES", sectorSubtype: null,
    agentName: "ChattBiz",
    createdAt: new Date("2026-12-03T00:44:10.965Z"),
    trialEndsAt: new Date("2026-12-17T00:44:14.695Z"), // still trial
    expired: false,
  },
  {
    name: "Jes-tech Solutions", slug: "jes-tech-solutions",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: null,
    agentName: "Jes-tech Sales Manager",
    createdAt: new Date("2026-12-07T22:13:58.458Z"),
    trialEndsAt: new Date("2026-12-21T22:14:45.308Z"), // still trial
    expired: false,
  },
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (username !== "Kevtech.ceo" || password !== "Ayinbisa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    // 1) Clean up orphan subscriptions (subs whose business no longer exists)
    //    This clears the phantom GHS 2,200 in totalRevenue.
    const allSubs = await db.subscription.findMany({ select: { id: true, businessId: true, amountPaid: true, status: true } });
    const allBusinesses = await db.business.findMany({ select: { id: true } });
    const businessIds = new Set(allBusinesses.map(b => b.id));
    let orphanSubsDeleted = 0;
    for (const sub of allSubs) {
      if (!businessIds.has(sub.businessId)) {
        await db.subscription.delete({ where: { id: sub.id } }).catch(() => {});
        orphanSubsDeleted++;
      }
    }

    // 2) Restore the 6 wiped business records
    let restored = 0;
    let skipped = 0;
    for (const r of RESTORE_BUSINESSES) {
      const existing = await db.business.findUnique({ where: { slug: r.slug } }).catch(() => null);
      if (existing) { skipped++; continue; }

      const business = await db.business.create({
        data: {
          name: r.name, slug: r.slug, type: r.type,
          sectorCategory: r.sectorCategory, sectorSubtype: r.sectorSubtype,
          agentName: r.agentName,
          country: "GH", currency: "GHS", timezone: "Africa/Accra", language: "en",
          status: "ACTIVE", plan: "STARTER",
          configuration: "{}", enabledModules: "[]",
          createdAt: r.createdAt,
          updatedAt: new Date(),
        },
      });

      // Restore subscription with original trial status
      await db.subscription.create({
        data: {
          businessId: business.id,
          status: r.expired ? "EXPIRED" : "TRIAL",
          plan: "TRIAL",
          startedAt: r.createdAt,
          trialEndsAt: r.trialEndsAt,
          currentPeriodEnd: null,
          amountPaid: 0,
          currency: "GHS",
          createdAt: r.createdAt,
          updatedAt: new Date(),
        },
      }).catch(() => {});

      restored++;
    }

    return NextResponse.json({
      ok: true,
      restored,
      skipped,
      orphanSubsDeleted,
      message: `Restored ${restored} businesses, skipped ${skipped} existing, deleted ${orphanSubsDeleted} orphan subscriptions.`,
    });
  } catch (e: any) {
    console.error("[ceo/restore-businesses] error:", e?.message);
    return NextResponse.json({ error: "Failed: " + e?.message }, { status: 500 });
  }
}
