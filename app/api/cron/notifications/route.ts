import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { runNotificationReminders } from "@/lib/server/notification-events";
import { PRIVATE_NO_STORE } from "@/lib/server/http";

export const maxDuration = 60;

/** Comparaison du Bearer token à temps constant (même modèle que /api/cron/neon-warm). */
function bearerMatches(header: string, expected: string): boolean {
  const candidate = header.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Relances automatiques : lecture oubliée à 24 h et 3 jours, incitation à écrire
 * chaque jour, message « vous n'écrivez plus depuis un moment » après 3 jours.
 * Déclenché une fois par heure (Vercel Cron + CRON_SECRET).
 */
export async function GET(req: NextRequest) {
  const expected = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  if (!expected || !bearerMatches(header, expected)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  try {
    const result = await runNotificationReminders();
    return NextResponse.json({ ok: true, ...result }, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    console.error("cron/notifications: échec des relances", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
