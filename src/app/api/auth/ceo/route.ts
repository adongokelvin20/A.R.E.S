import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabase();
    const { username, password } = await req.json();

    // Two CEO logins:
    // 1. Kevtech.ceo / Ayinbisa → real data only (clears demo first)
    // 2. ares.ceo / Ayinbisa → seeds demo data then shows it (for flexing)
    const isRealCEO = username === "Kevtech.ceo" && password === "Ayinbisa";
    const isDemoCEO = username === "ares.ceo" && password === "Ayinbisa";

    if (!isRealCEO && !isDemoCEO) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // If demo CEO login — seed demo businesses first
    if (isDemoCEO) {
      try {
        await fetch(`${req.nextUrl.origin}/api/ceo/seed`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "Kevtech.ceo", password: "Ayinbisa" }),
        });
      } catch {}
    }

    // If real CEO login — clear any demo data first
    if (isRealCEO) {
      try {
        const demoSlugs = [
          "accra-fashion", "kumasi-food", "takoradi-tech", "bonga-beauty", "tamale-pharma", "cape-realestate",
          "adwoas-boutique", "osibisa-restaurant", "techplug-ghana", "abas-beauty", "mensah-pharmacy", "legon-homes", "cape-bookstore", "tamale-fresh-mart",
        ];
        for (const slug of demoSlugs) {
          const biz = await db.business.findUnique({ where: { slug } }).catch(() => null);
          if (biz) {
            try {
              const orders = await db.order.findMany({ where: { businessId: biz.id }, select: { id: true } });
              for (const o of orders) await db.orderItem.deleteMany({ where: { orderId: o.id } }).catch(() => {});
              await db.order.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.customer.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              const convos = await db.conversation.findMany({ where: { businessId: biz.id }, select: { id: true } });
              for (const c of convos) await db.message.deleteMany({ where: { conversationId: c.id } }).catch(() => {});
              await db.conversation.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.product.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.subscription.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.auditLog.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.user.deleteMany({ where: { businessId: biz.id } }).catch(() => {});
              await db.business.delete({ where: { id: biz.id } }).catch(() => {});
            } catch {}
          }
        }
      } catch {}
    }

    const businesses = await db.business.findMany({ select: { id: true, name: true, slug: true, plan: true, status: true, createdAt: true, country: true, currency: true, sectorCategory: true, sectorSubtype: true, agentName: true, _count: { select: { orders: true, customers: true, products: true, conversations: true } } } });
    const subscriptions = await db.subscription.findMany({ select: { businessId: true, status: true, plan: true, startedAt: true, trialEndsAt: true, currentPeriodEnd: true, amountPaid: true, currency: true } });
    const totalRevenue = subscriptions.filter(s => s.status === "ACTIVE").reduce((sum, s) => sum + (s.amountPaid || 0), 0);
    const totalOrders = await db.order.count();
    const confirmedOrders = await db.order.count({ where: { status: "CONFIRMED" } });
    const totalCustomers = await db.customer.count();
    const totalBusinesses = businesses.length;
    const activeBusinesses = businesses.filter(b => b.status === "ACTIVE").length;
    const businessStats = businesses.map(b => {
      const sub = subscriptions.find(s => s.businessId === b.id);
      return { id: b.id, name: b.name, slug: b.slug, plan: b.plan, status: b.status, createdAt: b.createdAt, country: b.country, currency: b.currency, sector: b.sectorCategory || b.sectorSubtype || "Unknown", agentName: b.agentName, orderCount: b._count.orders, customerCount: b._count.customers, productCount: b._count.products, conversationCount: b._count.conversations, subscription: sub ? { status: sub.status, plan: sub.plan, trialEndsAt: sub.trialEndsAt, currentPeriodEnd: sub.currentPeriodEnd, amountPaid: sub.amountPaid } : null };
    });
    return NextResponse.json({ authenticated: true, stats: { totalRevenue, totalOrders, confirmedOrders, totalCustomers, totalBusinesses, activeBusinesses }, businesses: businessStats });
  } catch (e: any) {
    console.error("[CEO login] error:", e?.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
