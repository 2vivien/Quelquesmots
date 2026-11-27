import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { requireUser } from "@/lib/server/auth";
import { PRIVATE_NO_STORE } from "@/lib/server/http";
import { isPushConfigured } from "@/lib/server/push";

/** État des abonnements push du lecteur connecté. */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const db = getDatabase();
  const rows = await db
    .select({ id: pushSubscriptions.id })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, auth.user.id))
    .limit(10);
  return NextResponse.json(
    { enabled: rows.length > 0, devices: rows.length, configured: isPushConfigured() },
    { headers: PRIVATE_NO_STORE },
  );
}
