import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every demo slug ever created by our seeders — covers 3 generations.
const ALL_DEMO_SLUGS = [
  // Gen 1 — from src/lib/ares-seed.ts
  "accra-threads", "bantuma-kitchen", "rising-stars-academy", "east-legon-estates", "clearflow-plumbing",
  // Gen 2 — earlier iteration
  "accra-fashion", "kumasi-food", "takoradi-tech", "bonga-beauty", "tamale-pharma", "cape-realestate",
  // Gen 3 — current /api/ceo/seed (8 paid + 1 pending = 9)
  "adwoas-boutique", "osibisa-restaurant", "techplug-ghana", "abas-beauty",
  "mensah-pharmacy", "legon-homes", "cape-bookstore", "tamale-fresh-mart",
  "labadi-beach-resort",
];

const DEMO_PHONES = [
  "+233241111111", "+233242222222", "+233243333333", "+233244444444",
  "+233245555555", "+233246666666", "+233247777777", "+233248888888",
  "+233249999999",
  "+233200000000",
];

async function wipeBusiness(businessId: string) {
  try {
    const orders = await db.order.findMany({ where: { businessId }, select: { id: true } });
    for (const o of orders) await db.orderItem.deleteMany({ where: { orderId: o.id } }).catch(() => {});
  } catch {}
  await db.order.deleteMany({ where: { businessId } }).catch(() => {});
  await db.customer.deleteMany({ where: { businessId } }).catch(() => {});
  try {
    const convos = await db.conversation.findMany({ where: { businessId }, select: { id: true } });
    for (const c of convos) await db.message.deleteMany({ where: { conversationId: c.id } }).catch(() => {});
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
  await db.business.delete({ where: { id: businessId } }).catch(() => {});
}

async function wipeAllDemoBusinesses() {
  const targets: { id: string }[] = [];
  for (const slug of ALL_DEMO_SLUGS) {
    const biz = await db.business.findUnique({ where: { slug }, select: { id: true } }).catch(() => null);
    if (biz) targets.push(biz);
  }
  for (const phone of DEMO_PHONES) {
    const strays = await db.business.findMany({ where: { phone }, select: { id: true } }).catch(() => []);
    for (const s of strays) if (!targets.find(t => t.id === s.id)) targets.push(s);
  }
  for (const t of targets) await wipeBusiness(t.id);
}

export async function POST(req: NextRequest) {
  try {
    await ensureDatabase();
    const { username, password } = await req.json();

    // Two CEO logins:
    // 1. Kevtech.ceo / Ayinbisa → REAL DATA ONLY. Wipe every demo business first.
    // 2. ares.ceo / Ayinbisa → SEED 8 demo businesses (with revenue) then show them.
    const isRealCEO = username === "Kevtech.ceo" && password === "Ayinbisa";
    const isDemoCEO = username === "ares.ceo" && password === "Ayinbisa";

    if (!isRealCEO && !isDemoCEO) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // ===== REAL CEO — nuclear wipe of every demo business =====
    if (isRealCEO) {
      try { await wipeAllDemoBusinesses(); } catch (e: any) {
        console.error("[CEO login] wipe failed:", e?.message);
      }
    }

    // ===== DEMO CEO — seed 8 demo businesses with revenue =====
    if (isDemoCEO) {
      try {
        await fetch(`${req.nextUrl.origin}/api/ceo/seed`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "Kevtech.ceo", password: "Ayinbisa" }),
        });
      } catch {}
    }

    let businesses = await db.business.findMany({
      select: {
        id: true, name: true, slug: true, plan: true, status: true, createdAt: true,
        country: true, currency: true, sectorCategory: true, sectorSubtype: true, agentName: true,
        _count: { select: { orders: true, customers: true, products: true, conversations: true } },
      },
    });

    // For DEMO CEO login — only show the 9 demo businesses (8 paid + 1 pending)
    if (isDemoCEO) {
      const demoSlugs = new Set([
        "adwoas-boutique", "osibisa-restaurant", "techplug-ghana", "abas-beauty",
        "mensah-pharmacy", "legon-homes", "cape-bookstore", "tamale-fresh-mart",
        "labadi-beach-resort",
      ]);
      businesses = businesses.filter(b => demoSlugs.has(b.slug));
    }

    const businessIds = new Set(businesses.map(b => b.id));

    // Clean up orphan subscriptions (subs whose business was deleted) so they
    // don't pollute totalRevenue / pendingPayments. Safe to run every login.
    const allSubs = await db.subscription.findMany({
      select: { id: true, businessId: true, status: true, plan: true, startedAt: true, trialEndsAt: true, currentPeriodEnd: true, amountPaid: true, currency: true },
    });
    const orphanSubs = allSubs.filter(s => !businessIds.has(s.businessId));
    for (const o of orphanSubs) {
      await db.subscription.delete({ where: { id: o.id } }).catch(() => {});
    }
    const subscriptions = allSubs.filter(s => businessIds.has(s.businessId));

    const totalRevenue = subscriptions.filter(s => s.status === "ACTIVE").reduce((sum, s) => sum + (s.amountPaid || 0), 0);

    // Pending payments = subscriptions with status "PENDING" (premium prospects who haven't paid yet)
    const pendingSubs = subscriptions.filter(s => s.status === "PENDING");
    const pendingPayments = pendingSubs.reduce((sum, s) => sum + (s.amountPaid || 0), 0);
    const nextPendingDueDate = pendingSubs
      .map(s => s.currentPeriodEnd || s.trialEndsAt)
      .filter((d): d is Date => !!d)
      .sort((a, b) => a.getTime() - b.getTime())[0] || null;

    // Count orders/customers only for the businesses being shown.
    // For demo CEO login, this means only demo-business orders/customers.
    const totalOrders = await db.order.count({ where: { businessId: { in: [...businessIds] } } });
    const confirmedOrders = await db.order.count({ where: { businessId: { in: [...businessIds] }, status: "CONFIRMED" } });
    const totalCustomers = await db.customer.count({ where: { businessId: { in: [...businessIds] } } });
    const totalBusinesses = businesses.length;
    const activeBusinesses = businesses.filter(b => b.status === "ACTIVE").length;
    const businessStats = businesses.map(b => {
      const sub = subscriptions.find(s => s.businessId === b.id);
      return {
        id: b.id, name: b.name, slug: b.slug, plan: b.plan, status: b.status, createdAt: b.createdAt,
        country: b.country, currency: b.currency,
        sector: b.sectorCategory || b.sectorSubtype || "Unknown",
        agentName: b.agentName,
        orderCount: b._count.orders, customerCount: b._count.customers,
        productCount: b._count.products, conversationCount: b._count.conversations,
        subscription: sub ? {
          status: sub.status, plan: sub.plan, trialEndsAt: sub.trialEndsAt,
          currentPeriodEnd: sub.currentPeriodEnd, amountPaid: sub.amountPaid,
        } : null,
      };
    });
    return NextResponse.json({
      authenticated: true,
      mode: isRealCEO ? "real" : "demo",
      stats: { totalRevenue, pendingPayments, nextPendingDueDate, totalOrders, confirmedOrders, totalCustomers, totalBusinesses, activeBusinesses },
      businesses: businessStats,
    });
  } catch (e: any) {
    console.error("[CEO login] error:", e?.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
