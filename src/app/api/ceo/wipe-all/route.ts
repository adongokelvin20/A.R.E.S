/**
 * POST /api/ceo/wipe-all
 *   { username, password }
 *
 * NUCLEAR WIPE — deletes EVERY business except the user's own "Kevtech" one
 * (matched by slug="kevtech"). Used by the Kevtech.ceo dashboard "Wipe ALL"
 * button to clear out real test signups so the dashboard shows a clean slate.
 *
 * Returns: { ok, deleted, skipped }
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function wipeBusiness(businessId: string) {
  try {
    const orders = await db.order.findMany({ where: { businessId }, select: { id: true } });
    for (const o of orders) {
      await db.orderItem.deleteMany({ where: { orderId: o.id } }).catch(() => {});
    }
  } catch {}
  await db.order.deleteMany({ where: { businessId } }).catch(() => {});
  await db.customer.deleteMany({ where: { businessId } }).catch(() => {});
  try {
    const convos = await db.conversation.findMany({ where: { businessId }, select: { id: true } });
    for (const c of convos) {
      await db.message.deleteMany({ where: { conversationId: c.id } }).catch(() => {});
    }
  } catch {}
  await db.conversation.deleteMany({ where: { businessId } }).catch(() => {});
  await db.product.deleteMany({ where: { businessId } }).catch(() => {});
  await db.subscription.deleteMany({ where: { businessId } }).catch(() => {});
  await db.auditLog.deleteMany({ where: { businessId } }).catch(() => {});
  await db.alert.deleteMany({ where: { businessId } }).catch(() => {});
  await db.insight.deleteMany({ where: { businessId } }).catch(() => {});
  await db.integration.deleteMany({ where: { businessId } }).catch(() => {});
  await db.paymentScreenshot.deleteMany({ where: { businessId } }).catch(() => {});
  await db.weeklyArchive.deleteMany({ where: { businessId } }).catch(() => {});
  await db.automation.deleteMany({ where: { businessId } }).catch(() => {});
  await db.knowledgeEntry.deleteMany({ where: { businessId } }).catch(() => {});
  await db.user.deleteMany({ where: { businessId } }).catch(() => {});
  try {
    await db.business.delete({ where: { id: businessId } });
    return true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    // Only the REAL CEO can wipe everything
    if (username !== "Kevtech.ceo" || password !== "Ayinbisa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    // Find ALL businesses, but spare the user's own Kevtech business + any
    // business whose slug contains "kevtech" (defensive).
    const all = await db.business.findMany({ select: { id: true, name: true, slug: true } });
    const spareSlugs = ["kevtech", "kevtech-ceo"];
    const toWipe = all.filter(b => !spareSlugs.includes(b.slug.toLowerCase()) && !b.slug.toLowerCase().includes("kevtech"));

    let deleted = 0;
    for (const b of toWipe) {
      const ok = await wipeBusiness(b.id);
      if (ok) deleted++;
      else console.error(`[ceo/wipe-all] Failed to delete ${b.name} (${b.slug})`);
    }

    const skipped = all.length - deleted;
    return NextResponse.json({
      ok: true,
      deleted,
      skipped,
      message: `Wiped ${deleted} businesses (${skipped} spared: Kevtech).`,
    });
  } catch (e: any) {
    console.error("[ceo/wipe-all] error:", e?.message);
    return NextResponse.json({ error: "Failed: " + e?.message }, { status: 500 });
  }
}
