import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { PRIVATE_NO_STORE, rateLimit } from "@/lib/server/http";
import { countUnreadNotifications } from "@/lib/server/repository";
import { sendPushToUser } from "@/lib/server/push";

/** Envoie une notification de test à tous les appareils abonnés du lecteur. */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const limited = await rateLimit(`push-test:${auth.user.id}`, 5, 60_000);
  if (limited) return limited;
  const badge = await countUnreadNotifications(auth.user.id);
  const delivered = await sendPushToUser(auth.user.id, {
    title: "Ça marche !",
    body: "Vous recevrez ici les nouveaux textes et nos rappels de lecture.",
    url: "/notifications",
    tag: "push-test",
    badgeCount: badge,
  });
  return NextResponse.json({ delivered }, { headers: PRIVATE_NO_STORE });
}
