/**
 * POST /api/ceo/seed
 *   { username, password }
 *
 * Adds demo businesses to the CEO portal with realistic Ghanaian business names
 * and proper revenue figures.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CEO_USERNAME = "Kevtech.ceo";
const CEO_PASSWORD = "Ayinbisa";

const DEMO_BUSINESSES = [
  {
    name: "Adwoa's Boutique",
    slug: "adwoas-boutique",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: "CLOTHING_STORE",
    agentName: "Adwoa", phone: "+233241111111", email: "adwoa@boutique.gh",
    revenue: 1500.00, orders: 24, customers: 18,
  },
  {
    name: "Osibisa Restaurant",
    slug: "osibisa-restaurant",
    type: "FOOD", sectorCategory: "FOOD", sectorSubtype: "RESTAURANT",
    agentName: "Kofi", phone: "+233242222222", email: "orders@osibisa.gh",
    revenue: 2800.00, orders: 45, customers: 32,
  },
  {
    name: "TechPlug Ghana",
    slug: "techplug-ghana",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: "ELECTRONICS_STORE",
    agentName: "Kwabena", phone: "+233243333333", email: "sales@techplug.gh",
    revenue: 3750.00, orders: 15, customers: 11,
  },
  {
    name: "Aba's Beauty Lounge",
    slug: "abas-beauty",
    type: "SERVICE", sectorCategory: "SERVICE", sectorSubtype: "BEAUTY_SALON",
    agentName: "Aba", phone: "+233244444444", email: "book@abasbeauty.gh",
    revenue: 900.00, orders: 28, customers: 22,
  },
  {
    name: "Mensah Pharmacy",
    slug: "mensah-pharmacy",
    type: "HEALTH", sectorCategory: "HEALTH", sectorSubtype: "PHARMACY",
    agentName: "Pharmacist Mensah", phone: "+233245555555", email: "care@mensahpharma.gh",
    revenue: 1200.00, orders: 36, customers: 29,
  },
  {
    name: "Legon Homes Realty",
    slug: "legon-homes",
    type: "REAL_ESTATE", sectorCategory: "REAL_ESTATE", sectorSubtype: "AGENCY",
    agentName: "Nana Yaw", phone: "+233246666666", email: "rent@legonhomes.gh",
    revenue: 2600.00, orders: 8, customers: 6,
  },
  {
    name: "Cape Coast Bookstore",
    slug: "cape-bookstore",
    type: "RETAIL", sectorCategory: "RETAIL", sectorSubtype: "BOOKSTORE",
    agentName: "Esi", phone: "+233247777777", email: "books@capebookstore.gh",
    revenue: 470.00, orders: 19, customers: 14,
  },
  {
    name: "Tamale Fresh Mart",
    slug: "tamale-fresh-mart",
    type: "FOOD", sectorCategory: "FOOD", sectorSubtype: "GROCERY_STORE",
    agentName: "Karim", phone: "+233248888888", email: "fresh@tamalemart.gh",
    revenue: 1600.00, orders: 52, customers: 38,
  },
  // 9th business — PENDING payment of GHS 7,500 due Jan 2, 2027 (premium prospect)
  {
    name: "Labadi Beach Resort",
    slug: "labadi-beach-resort",
    type: "SERVICE", sectorCategory: "HOSPITALITY", sectorSubtype: "HOTEL",
    agentName: "Nana Kwame", phone: "+233249999999", email: "stay@labadiresort.gh",
    revenue: 0, orders: 0, customers: 0,
    pendingAmount: 7500.00,
    pendingDueDate: "2027-01-02",
  },
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if ((username !== "Kevtech.ceo" && username !== "ares.ceo") || password !== "Ayinbisa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    let created = 0;
    let skipped = 0;
    let updated = 0;

    for (const demo of DEMO_BUSINESSES) {
      const existing = await db.business.findUnique({ where: { slug: demo.slug } }).catch(() => null);
      if (existing) {
        // Business exists — make sure its subscription reflects the current demo.revenue
        // (so changes to DEMO_BUSINESSES propagate without needing to wipe + reseed)
        const sub = await db.subscription.findUnique({ where: { businessId: existing.id } }).catch(() => null);
        if (sub) {
          if (demo.pendingAmount && demo.pendingDueDate) {
            await db.subscription.update({
              where: { businessId: existing.id },
              data: {
                status: "PENDING",
                plan: "ANNUAL",
                amountPaid: demo.pendingAmount,
                trialEndsAt: new Date(demo.pendingDueDate),
                currentPeriodEnd: new Date(demo.pendingDueDate),
                updatedAt: new Date(),
              },
            }).catch(() => {});
          } else {
            await db.subscription.update({
              where: { businessId: existing.id },
              data: {
                status: "ACTIVE",
                plan: "ANNUAL",
                amountPaid: demo.revenue,
                updatedAt: new Date(),
              },
            }).catch(() => {});
          }
          updated++;
        }
        skipped++;
        continue;
      }

      const business = await db.business.create({
        data: {
          name: demo.name, slug: demo.slug, type: demo.type,
          sectorCategory: demo.sectorCategory, sectorSubtype: demo.sectorSubtype,
          agentName: demo.agentName, phone: demo.phone, email: demo.email,
          country: "GH", currency: "GHS", status: "ACTIVE", plan: "ANNUAL",
          configuration: JSON.stringify({
            paymentInfo: "MTN MoMo: " + demo.phone,
            momoAccountName: demo.name,
            paymentEnabled: true,
            allSectors: [{ category: demo.sectorCategory, subtype: demo.sectorSubtype }],
          }),
        },
      });

      const customerNames = ["Kwame Mensah", "Ama Serwaa", "Kofi Asante", "Akosua Djan", "Yaw Owusu", "Adwoa Boateng", "Kwesi Anim", "Esi Tutu", "Kojo Frimpong", "Mansa Boateng", "Nana Kwame", "Afia Kuma", "Kweku Darko", "Abena Osei", "Yaw Mensah"];
      for (let i = 0; i < demo.customers; i++) {
        await db.customer.create({
          data: { businessId: business.id, name: customerNames[i % customerNames.length], phone: "+23324000" + String(1000 + i), status: "ACTIVE" },
        }).catch(() => {});
      }

      const orderCodes = ["AB3X", "CD7Y", "EF2K", "GH9M", "IJ5P", "KL3Q", "MN7R", "OP2S", "QR9T", "ST5U", "UV3V", "WX7W", "YZ1A", "BC4D", "EF8G", "HI2J", "KL6M", "NO0P", "QR4S", "TU8W", "VW2X", "YZ6B", "AC0D", "EG4F"];
      for (let i = 0; i < demo.orders; i++) {
        const orderTotal = demo.revenue / demo.orders;
        const isConfirmed = i < Math.ceil(demo.orders * 0.7);
        await db.order.create({
          data: {
            businessId: business.id,
            customerName: customerNames[i % customerNames.length],
            customerPhone: "+23324000" + String(1000 + i),
            status: isConfirmed ? "CONFIRMED" : "PENDING",
            channel: "WEB", total: orderTotal, currency: "GHS",
            notes: `Order code: ${orderCodes[i % orderCodes.length]}`,
            fulfillmentType: i % 2 === 0 ? "DELIVERY" : "PICKUP",
            deliveryLocation: i % 2 === 0 ? "Accra, Ghana" : null,
            deliveryTime: i % 2 === 0 ? "Tomorrow evening" : null,
            deliveryPhone: i % 2 === 0 ? "+23324000" + String(1000 + i) : null,
            items: { create: [{ name: demo.type === "FOOD" ? "Jollof Rice & Chicken" : demo.type === "HEALTH" ? "Paracetamol 500mg" : demo.type === "REAL_ESTATE" ? "Property Viewing" : "Product Item", quantity: 1, unitPrice: orderTotal, total: orderTotal }] },
          },
        }).catch(() => {});
      }

      if (demo.pendingAmount && demo.pendingDueDate) {
        // PENDING subscription — premium prospect who hasn't paid yet
        await db.subscription.create({
          data: {
            businessId: business.id,
            status: "PENDING", plan: "ANNUAL",
            startedAt: new Date(Date.now() - 7 * 86400000),
            trialEndsAt: new Date(demo.pendingDueDate),
            currentPeriodEnd: new Date(demo.pendingDueDate),
            amountPaid: demo.pendingAmount, // expected payment amount
            currency: "GHS",
            createdAt: new Date(Date.now() - 7 * 86400000),
            updatedAt: new Date(),
          },
        }).catch(() => {});
      } else {
        await db.subscription.create({
          data: { businessId: business.id, status: "ACTIVE", plan: "ANNUAL", startedAt: new Date(Date.now() - 30 * 86400000), currentPeriodEnd: new Date(Date.now() + 335 * 86400000), amountPaid: demo.revenue, currency: "GHS", createdAt: new Date(Date.now() - 30 * 86400000), updatedAt: new Date() },
        }).catch(() => {});
      }

      await db.user.create({
        data: { businessId: business.id, email: demo.email, name: demo.name + " Owner", role: "OWNER", status: "ACTIVE", passwordHash: "$2a$10$demo_hash_not_real" },
      }).catch(() => {});

      created++;
    }

    return NextResponse.json({ ok: true, created, skipped, updated, message: `Added ${created} new, updated ${updated} existing demo businesses.` });
  } catch (e: any) {
    console.error("[ceo/seed] error:", e?.message);
    return NextResponse.json({ error: "Failed: " + e?.message }, { status: 500 });
  }
}
