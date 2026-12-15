/**
 * POST /api/ceo/clear-demo
 *   { username, password }
 *
 * NUCLEAR WIPE — deletes EVERY known demo business and all its data.
 * Used by Kevtech.ceo login to guarantee a real-data-only view.
 *
 * Covers three generations of demo slugs:
 *   Gen 1 (ares-seed.ts):  accra-threads, bantuma-kitchen, rising-stars-academy,
 *                          east-legon-estates, clearflow-plumbing
 *   Gen 2 (older clear):   accra-fashion, kumasi-food, takoradi-tech, bonga-beauty,
 *                          tamale-pharma, cape-realestate
 *   Gen 3 (current seed):  adwoas-boutique, osibisa-restaurant, techplug-ghana,
 *                          abas-beauty, mensah-pharmacy, legon-homes,
 *                          cape-bookstore, tamale-fresh-mart
 *
 * Also catches strays via demo phone-number pattern.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DEMO_SLUGS = [
  // Gen 1 — from src/lib/ares-seed.ts
  "accra-threads", "bantuma-kitchen", "rising-stars-academy", "east-legon-estates", "clearflow-plumbing",
  // Gen 2 — earlier iteration
  "accra-fashion", "kumasi-food", "takoradi-tech", "bonga-beauty", "tamale-pharma", "cape-realestate",
  // Gen 3 — current /api/ceo/seed (8 paid + 1 pending = 9)
  "adwoas-boutique", "osibisa-restaurant", "techplug-ghana", "abas-beauty",
  "mensah-pharmacy", "legon-homes", "cape-bookstore", "tamale-fresh-mart",
  "labadi-beach-resort",
];

// Demo phone numbers used by the seeders — anything matching is a demo business.
const DEMO_PHONES = [
  "+233241111111", "+233242222222", "+233243333333", "+233244444444",
  "+233245555555", "+233246666666", "+233247777777", "+233248888888",
  "+233249999999", // Labadi Beach Resort (pending payment prospect)
  "+233200000000", // ares-seed.ts uses this for all 5 businesses
];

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

    if ((username !== "Kevtech.ceo" && username !== "ares.ceo") || password !== "Ayinbisa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    // 1) Collect every demo business by slug
    const targets: { id: string; name: string; slug: string }[] = [];
    for (const slug of DEMO_SLUGS) {
      const biz = await db.business.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } }).catch(() => null);
      if (biz) targets.push(biz);
    }

    // 2) Also catch strays by demo phone numbers
    for (const phone of DEMO_PHONES) {
      const strays = await db.business.findMany({ where: { phone }, select: { id: true, name: true, slug: true } }).catch(() => []);
      for (const s of strays) {
        if (!targets.find(t => t.id === s.id)) targets.push(s);
      }
    }

    // 3) Wipe each one
    let deleted = 0;
    for (const t of targets) {
      const ok = await wipeBusiness(t.id);
      if (ok) deleted++;
      else console.error(`[ceo/clear-demo] Failed to delete ${t.name} (${t.slug})`);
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
