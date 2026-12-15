/**
 * POST /api/ceo/clear-demo
 *   { username, password }
 *
 * Deletes ALL demo businesses and their associated data from the CEO portal.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CEO_USERNAME = "Kevtech.ceo";
const CEO_PASSWORD = "Ayinbisa";

const DEMO_SLUGS = [
  "accra-fashion", "kumasi-food", "takoradi-tech", "bonga-beauty", "tamale-pharma", "cape-realestate",
  "adwoas-boutique", "osibisa-restaurant", "techplug-ghana", "abas-beauty", "mensah-pharmacy", "legon-homes", "cape-bookstore", "tamale-fresh-mart",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if ((username !== "Kevtech.ceo" && username !== "ares.ceo") || password !== "Ayinbisa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    let deleted = 0;

    for (const slug of DEMO_SLUGS) {
      const business = await db.business.findUnique({ where: { slug } }).catch(() => null);
      if (!business) continue;

      // Delete all related data
      try {
        const orders = await db.order.findMany({ where: { businessId: business.id }, select: { id: true } });
        for (const order of orders) {
          await db.orderItem.deleteMany({ where: { orderId: order.id } }).catch(() => {});
        }
        await db.order.deleteMany({ where: { businessId: business.id } }).catch(() => {});
      } catch {}

      try { await db.customer.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}

      try {
        const convos = await db.conversation.findMany({ where: { businessId: business.id }, select: { id: true } });
        for (const convo of convos) {
          await db.message.deleteMany({ where: { conversationId: convo.id } }).catch(() => {});
        }
        await db.conversation.deleteMany({ where: { businessId: business.id } }).catch(() => {});
      } catch {}

      try { await db.product.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.subscription.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.auditLog.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.alert.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.insight.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.integration.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.paymentScreenshot.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.weeklyArchive.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}
      try { await db.user.deleteMany({ where: { businessId: business.id } }).catch(() => {}); } catch {}

      try {
        await db.business.delete({ where: { id: business.id } });
        deleted++;
      } catch (e: any) {
        console.error(`[ceo/clear-demo] Failed to delete ${business.name}:`, e?.message);
      }
    }

    return NextResponse.json({
      ok: true,
      deleted,
      message: `Deleted ${deleted} demo businesses. CEO portal is now clean.`,
    });
  } catch (e: any) {
    console.error("[ceo/clear-demo] error:", e?.message);
    return NextResponse.json({ error: "Failed: " + e?.message }, { status: 500 });
  }
}
