import webpush from "web-push";
import { eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db";
import { pushSubscriptions } from "@/db/schema";

/** Charge utile envoyée au service worker (clé et données lues dans `public/sw.js`). */
export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
  notificationId?: string;
  badgeCount?: number;
}

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT ?? "mailto:bonjour@quelquemots.fr";

let configured = false;
let configureFailed = false;

function configure(): boolean {
  if (!publicKey || !privateKey || configured) return Boolean(publicKey && privateKey);
  if (configureFailed) return false;
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  } catch (error) {
    configureFailed = true;
    console.error(
      "push: cles VAPID invalides, envoi desactive",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
  configured = true;
  return true;
}

/** Vrai si les clés VAPID sont présentes (le serveur peut envoyer des push). */
export function isPushConfigured(): boolean {
  return Boolean(publicKey && privateKey);
}

/** Identifiants des lecteurs ayant au moins un abonnement push actif. */
export async function getSubscribedUserIds(): Promise<string[]> {
  const db = getDatabase();
  const rows = await db
    .selectDistinct({ userId: pushSubscriptions.userId })
    .from(pushSubscriptions);
  return rows.map((row) => row.userId);
}

/** Envoie une notification à tous les appareils d'un lecteur. Retourne le nombre d'envois réussis. */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<number> {
  if (!configure()) return 0;
  const db = getDatabase();
  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
  if (subscriptions.length === 0) return 0;

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url,
    tag: payload.tag ?? `qm-${Date.now()}`,
    icon: "/icons/icon-192.png",
    // `badge` = compteur réel : le système affiche « 99+ » au-delà de 99.
    // `badgeIcon` = icône mono utilisée par Android.
    badge: Math.max(0, payload.badgeCount ?? 0),
    badgeIcon: "/icons/badge-72.png",
    notificationId: payload.notificationId ?? null,
  });

  const results = await Promise.allSettled(
    subscriptions.map(async (subscription) => {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dhKey, auth: subscription.authKey },
        },
        body,
        { TTL: 24 * 60 * 60, urgency: "normal" },
      );
      return subscription.id;
    }),
  );

  const deadIds: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") return;
    const error = result.reason as { statusCode?: number };
    // 404/410 = abonnement expiré ou révoqué : on le retire pour ne plus réessayer.
    if (error?.statusCode === 404 || error?.statusCode === 410) {
      deadIds.push(subscriptions[index]!.id);
    } else {
      console.error("push: envoi impossible", error);
    }
  });

  const toRemove = [...new Set(deadIds)];
  if (toRemove.length > 0) {
    await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, toRemove));
  }

  return results.filter((r) => r.status === "fulfilled").length;
}
