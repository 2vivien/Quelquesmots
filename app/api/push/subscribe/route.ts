import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { requireUser } from "@/lib/server/auth";
import { parseJsonBody, PRIVATE_NO_STORE, rateLimit } from "@/lib/server/http";
import { pushSubscriptionSchema, pushUnsubscribeSchema } from "@/lib/server/schemas";

/** Enregistre (ou remplace) l'abonnement push de l'appareil courant. */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const limited = await rateLimit(`push-sub:${auth.user.id}`, 20, 60_000);
  if (limited) return limited;
  const body = await parseJsonBody(req, pushSubscriptionSchema);
  if (!body.ok) return body.response;

  const db = getDatabase();
  const values = {
    userId: auth.user.id,
    endpoint: body.data.endpoint,
    p256dhKey: body.data.keys.p256dh,
    authKey: body.data.keys.auth,
    userAgent: req.headers.get("user-agent")?.slice(0, 512) ?? "",
    createdAt: new Date(),
  };
  await db.insert(pushSubscriptions).values(values)
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values });
  return NextResponse.json({ ok: true }, { headers: PRIVATE_NO_STORE });
}

/** Supprime l'abonnement push de l'appareil courant. */
export async function DELETE(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody(req, pushUnsubscribeSchema);
  if (!body.ok) return body.response;
  const db = getDatabase();
  await db.delete(pushSubscriptions).where(and(
    eq(pushSubscriptions.endpoint, body.data.endpoint),
    eq(pushSubscriptions.userId, auth.user.id),
  ));
  return NextResponse.json({ ok: true }, { headers: PRIVATE_NO_STORE });
}
