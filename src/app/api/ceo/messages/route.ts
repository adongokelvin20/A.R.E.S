/**
 * GET /api/ceo/messages
 *   { username, password }
 *
 * Returns all contact messages for the CEO portal.
 */
import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CEO_USERNAME = "Kevtech.ceo";
const CEO_PASSWORD = "Ayinbisa";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username");
  const password = searchParams.get("password");

  if ((username !== "Kevtech.ceo" && username !== "ares.ceo") || password !== "Ayinbisa") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureDatabase();

    try {
      await db.$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "ContactMessage" ("id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "businessName" TEXT, "subject" TEXT, "message" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'NEW', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id"))`
      );
    } catch {}

    const messages = await db.$queryRawUnsafe(
      `SELECT * FROM "ContactMessage" ORDER BY "createdAt" DESC LIMIT 100`
    );

    return NextResponse.json({ messages });
  } catch (e: any) {
    console.error("[ceo/messages] error:", e?.message);
    return NextResponse.json({ messages: [] });
  }
}
