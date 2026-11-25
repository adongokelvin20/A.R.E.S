/**
 * POST /api/store/checkout
 *   { slug, items, fulfillmentType, customerName, customerPhone, deliveryLocation, deliveryTime, total }
 *
 * Direct checkout from cart — no AI chat needed.
 * Creates the order and returns the order code + payment info.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    await ensureDatabase();

    const body = await req.json();
    const { slug, items, fulfillmentType, customerName, customerPhone, deliveryLocation, deliveryTime, total } = body;

    if (!slug || !items || !items.length || !customerName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const business = await db.business.findUnique({
      where: { slug },
      select: { id: true, name: true, currency: true, configuration: true, status: true },
    });

    if (!business) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    if (business.status === "SUSPENDED") {
      return NextResponse.json({ error: "This store is currently unavailable." }, { status: 403 });
    }

    // Generate unique order code
    const orderCode = Math.random().toString(36).slice(2, 6).toUpperCase();

    // Create the order
    const order = await db.order.create({
      data: {
        businessId: business.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone?.trim() || null,
        status: "PENDING",
        channel: "WEB",
        total: parseFloat(total) || items.reduce((s: number, i: any) => s + (i.unitPrice * i.quantity), 0),
        currency: business.currency || "GHS",
        notes: `Order code: ${orderCode}\nCustomer: ${customerName}\nFulfillment: ${fulfillmentType}\nDirect checkout (no chat)`,
        fulfillmentType: fulfillmentType || "PICKUP",
        deliveryLocation: deliveryLocation?.trim() || null,
        deliveryTime: deliveryTime?.trim() || null,
        deliveryPhone: customerPhone?.trim() || null,
        items: {
          create: items.map((i: any) => ({
            name: i.productName,
            quantity: i.quantity || 1,
            unitPrice: i.unitPrice,
            total: i.unitPrice * (i.quantity || 1),
          })),
        },
      },
    });

    // Try to link items to products
    try {
      for (const item of items) {
        const product = await db.product.findFirst({
          where: { businessId: business.id, name: { equals: item.productName, mode: "insensitive" } },
          select: { id: true },
        });
        if (product) {
          await db.orderItem.updateMany({
            where: { orderId: order.id, name: item.productName },
            data: { productId: product.id },
          });
        }
      }
    } catch {}

    // Parse payment info
    let paymentInfo = ""; let momoAccountName = ""; let paymentEnabled = true;
    try {
      const config = JSON.parse(business.configuration || "{}");
      paymentInfo = config.paymentInfo || "";
      momoAccountName = config.momoAccountName || "";
      paymentEnabled = config.paymentEnabled !== false;
    } catch {}

    // Build response
    let paymentMessage = "";
    if (paymentEnabled && paymentInfo) {
      const accountNameLine = momoAccountName ? `\nAccount Name: ${momoAccountName}` : "";
      paymentMessage = `\n\nYour order code is [${orderCode}]. Use this as your payment reference.\n\nPAYMENT METHODS\n${paymentInfo}${accountNameLine}\n\nSend a screenshot of your payment to confirm.`;
    } else {
      paymentMessage = `\n\nYour order code is [${orderCode}]. Your order has been placed! We'll get that ready for you.`;
    }

    return NextResponse.json({
      ok: true,
      orderCode,
      orderId: order.id,
      total: order.total,
      currency: order.currency,
      paymentInfo: paymentEnabled ? paymentInfo : null,
      momoAccountName: paymentEnabled ? momoAccountName : null,
      message: `Order placed! Code: ${orderCode}${paymentMessage}`,
    });
  } catch (e: any) {
    console.error("[checkout] error:", e?.message);
    return NextResponse.json({ error: "Failed to place order. Please try again." }, { status: 500 });
  }
}
