/**
 * POST /api/contact
 *   { name, email, businessName, subject, message }
 *
 * Public endpoint — anyone can submit a message.
 * Stored in the database, visible in the CEO portal.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabase();

    const body = await req.json();
    const { name, email, businessName, subject, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email, and message are required" }, { status: 400 });
    }

    // Store as an alert in the AuditLog table (as a contact message)
    // This avoids needing a new table — uses existing infrastructure
    try {
      await db.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "ContactMessage" ("id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "businessName" TEXT, "subject" TEXT, "message" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'NEW', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id"))`
      );
    } catch {}

    const id = `cm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await db.$executeRawUnsafe(
      `INSERT INTO "ContactMessage" ("id", "name", "email", "businessName", "subject", "message", "status", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, 'NEW', NOW())`,
      id,
      name.trim(),
      email.trim().toLowerCase(),
      businessName?.trim() || null,
      subject?.trim() || "General Inquiry",
      message.trim()
    );

    return NextResponse.json({
      ok: true,
      message: "Message sent! We'll get back to you within 24 hours.",
    });
  } catch (e: any) {
    console.error("[contact] error:", e?.message);
    return NextResponse.json({ error: "Failed to send message. Please try again." }, { status: 500 });
  }
}
