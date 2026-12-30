/**
 * Événements de notification liés à la PWA : nouvelle publication (broadcast) et
 * relances automatiques (24 h, 3 jours, écriture quotidienne).
 *
 * Les notifications sont inscrites en base comme les autres ; le push n'est envoyé
 * qu'aux lecteurs ayant un abonnement actif (ils ont accepté les notifications).
 */
import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, inArray, isNull, lte, ne } from "drizzle-orm";
import { getDatabase } from "@/db";
import { notifications, posts, users } from "@/db/schema";
import type { NotificationKind } from "@/features/notifications/types/notifications.types";
import type { PostRecord } from "@/features/posts/types/posts.types";
import { getSubscribedUserIds, sendPushToUser } from "./push";
import { countUnreadNotifications } from "./repository";

const DAY_MS = 24 * 60 * 60 * 1000;
const BRAND_USERNAME = "Quelques mots";
const BRAND_AVATAR = "/icons/icon-192.png";

interface PushCopy {
  title: string;
  body: string;
  url: string;
  tag: string;
}

interface NotificationEntry {
  userId: string;
  type: NotificationKind;
  actorId?: string | null;
  actorUsername: string;
  actorAvatarUrl: string;
  postId?: string | null;
  postTitle?: string;
}

async function deliver(userId: string, entry: NotificationEntry, copy: PushCopy): Promise<boolean> {
  const db = getDatabase();
  const id = randomUUID();
  await db.insert(notifications).values({
    id,
    userId: entry.userId,
    actorId: entry.actorId ?? null,
    actorIds: entry.actorId ? [entry.actorId] : [],
    type: entry.type,
    actorUsername: entry.actorUsername.slice(0, 32),
    actorAvatarUrl: entry.actorAvatarUrl.slice(0, 512),
    postId: entry.postId ?? null,
    commentId: null,
    postTitle: (entry.postTitle ?? "").slice(0, 120),
    readAt: null,
    createdAt: new Date(),
  });
  const badge = await countUnreadNotifications(userId);
  const pushed = await sendPushToUser(userId, { ...copy, notificationId: id, badgeCount: badge });
  return pushed > 0;
}

/** Prévient tous les lecteurs connectés qu'un nouveau texte vient d'être publié. */
export async function notifyNewPost(post: PostRecord): Promise<{ created: number; pushed: number }> {
  if (post.status !== "PUBLISHED" || post.visibility !== "PUBLIC") return { created: 0, pushed: 0 };
  const db = getDatabase();
  const where = [eq(users.status, "ACTIVE")];
  if (post.authorId) where.push(ne(users.id, post.authorId));
  const recipients = await db.select({ id: users.id }).from(users).where(and(...where));
  if (recipients.length === 0) return { created: 0, pushed: 0 };

  const now = new Date();
  const rows = recipients.map((recipient) => ({
    id: randomUUID(),
    userId: recipient.id,
    actorId: post.authorId ?? null,
    actorIds: post.authorId ? [post.authorId] : [],
    type: "NEW_POST" as const,
    actorUsername: post.authorUsername,
    actorAvatarUrl: post.authorAvatarUrl,
    postId: post.id,
    commentId: null,
    postTitle: post.title,
    readAt: null,
    createdAt: now,
  }));
  const inserted = await db.insert(notifications).values(rows).returning({ id: notifications.id, userId: notifications.userId });

  const subscribed = new Set(await getSubscribedUserIds());
  let pushed = 0;
  for (const item of inserted) {
    if (!subscribed.has(item.userId)) continue;
    const badge = await countUnreadNotifications(item.userId);
    pushed += await sendPushToUser(item.userId, {
      title: `${post.authorUsername} a publié « ${post.title} »`,
      body: "Un nouveau texte vous attend. Viens le lire sur Quelques mots.",
      url: `/mots/${post.id}`,
      tag: `new-post-${post.id}`,
      notificationId: item.id,
      badgeCount: badge,
    });
  }
  return { created: inserted.length, pushed };
}

interface ReminderSpec {
  type: "READ_REMINDER_24H" | "READ_REMINDER_3D";
  markColumn: "reminded24hAt" | "reminded3dAt";
  ageMs: number;
  title: string;
  body: (postTitle: string) => string;
  tag: string;
}

const READ_REMINDERS: ReminderSpec[] = [
  {
    type: "READ_REMINDER_24H",
    markColumn: "reminded24hAt",
    ageMs: DAY_MS,
    title: "Vous avez oublié de lire un texte",
    body: (postTitle) => `« ${postTitle} » vous attend encore. Prenez un moment pour le découvrir.`,
    tag: "read-reminder-24h",
  },
  {
    type: "READ_REMINDER_3D",
    markColumn: "reminded3dAt",
    ageMs: 3 * DAY_MS,
    title: "Vous avez manqué des textes sur Quelques mots",
    body: () => "C'est le moment de lire quelque chose - il y a tant de mots à découvrir.",
    tag: "read-reminder-3d",
  },
];

async function runReadReminder(spec: ReminderSpec, now: Date): Promise<number> {
  const db = getDatabase();
  const threshold = new Date(now.getTime() - spec.ageMs);
  const candidates = await db
    .select()
    .from(notifications)
    .where(and(
      eq(notifications.type, "NEW_POST"),
      isNull(notifications.readAt),
      isNull(notifications[spec.markColumn]),
      lte(notifications.createdAt, threshold),
    ))
    .orderBy(desc(notifications.createdAt))
    .limit(200);

  const byUser = new Map<string, typeof candidates>();
  for (const row of candidates) {
    const group = byUser.get(row.userId) ?? [];
    group.push(row);
    byUser.set(row.userId, group);
  }

  let sent = 0;
  for (const [userId, group] of byUser) {
    try {
      const target = group[0]!;
      const pushed = await deliver(userId, {
        userId,
        type: spec.type,
        actorUsername: BRAND_USERNAME,
        actorAvatarUrl: BRAND_AVATAR,
        postId: target.postId,
        postTitle: target.postTitle,
      }, {
        title: spec.title,
        body: spec.body(target.postTitle),
        url: target.postId ? `/mots/${target.postId}` : "/notifications",
        tag: `${spec.tag}-${userId}`,
      });
      if (pushed) sent += 1;
      await db
        .update(notifications)
        .set({ [spec.markColumn]: now })
        .where(inArray(notifications.id, group.map((row) => row.id)));
    } catch (error) {
      console.error(`cron/notifications: ${spec.type} echoue pour un lecteur`, error);
    }
  }
  return sent;
}

async function runWriteReminders(now: Date, subscribedIds: string[]): Promise<{ daily: number; inactive: number }> {
  if (subscribedIds.length === 0) return { daily: 0, inactive: 0 };
  const db = getDatabase();
  const recentAccount = new Date(now.getTime() - DAY_MS);
  const eligible = await db
    .select({ id: users.id })
    .from(users)
    .where(and(
      inArray(users.id, subscribedIds),
      eq(users.status, "ACTIVE"),
      lte(users.createdAt, recentAccount),
    ));

  const dayStart = new Date(now);
  dayStart.setUTCHours(0, 0, 0, 0);
  const threeDaysAgo = new Date(now.getTime() - 3 * DAY_MS);
  let daily = 0;
  let inactive = 0;

  for (const user of eligible) {
    try {
    const lastPosts = await db
      .select({ publishedAt: posts.publishedAt })
      .from(posts)
      .where(and(eq(posts.authorId, user.id), eq(posts.status, "PUBLISHED")))
      .orderBy(desc(posts.publishedAt))
      .limit(1);
    const lastPublishedAt = lastPosts[0]?.publishedAt ?? null;

    if (!lastPublishedAt || lastPublishedAt < threeDaysAgo) {
      const existing = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(and(
          eq(notifications.userId, user.id),
          eq(notifications.type, "WRITE_INACTIVE"),
          gte(notifications.createdAt, threeDaysAgo),
        ))
        .limit(1);
      if (existing.length === 0) {
        await deliver(user.id, {
          userId: user.id,
          type: "WRITE_INACTIVE",
          actorUsername: BRAND_USERNAME,
          actorAvatarUrl: BRAND_AVATAR,
        }, {
          title: "Vous n'écrivez plus depuis un moment",
          body: "Découvrez ce qui se passe sur Quelques mots, ou revenez poser quelques lignes.",
          url: "/studio",
          tag: `write-inactive-${user.id}`,
        });
        inactive += 1;
      }
      continue;
    }

    if (lastPublishedAt < dayStart) {
      const existing = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(and(
          eq(notifications.userId, user.id),
          eq(notifications.type, "WRITE_REMINDER"),
          gte(notifications.createdAt, dayStart),
        ))
        .limit(1);
      if (existing.length === 0) {
        await deliver(user.id, {
          userId: user.id,
          type: "WRITE_REMINDER",
          actorUsername: BRAND_USERNAME,
          actorAvatarUrl: BRAND_AVATAR,
        }, {
          title: "C'est le moment d'écrire",
          body: "Quelques mots vous attendent. Prenez quelques minutes pour poser votre texte.",
          url: "/studio",
          tag: `write-daily-${user.id}`,
        });
        daily += 1;
      }
    }
    } catch (error) {
      console.error("cron/notifications: write reminder echoue pour un lecteur", error);
    }
  }
  return { daily, inactive };
}

/** Exécuté par le cron (1 fois par heure). Retourne les compteurs pour observabilité. */
export async function runNotificationReminders(now = new Date()): Promise<{
  read24h: number;
  read3d: number;
  writeDaily: number;
  writeInactive: number;
}> {
  let subscribedIds: string[] = [];
  try {
    subscribedIds = await getSubscribedUserIds();
  } catch (error) {
    console.error("cron/notifications: getSubscribedUserIds echoue", error);
  }
  let read24h = 0;
  let read3d = 0;
  let daily = 0;
  let inactive = 0;
  try {
    read24h = await runReadReminder(READ_REMINDERS[0]!, now);
  } catch (error) {
    console.error("cron/notifications: read24h echoue", error);
  }
  try {
    read3d = await runReadReminder(READ_REMINDERS[1]!, now);
  } catch (error) {
    console.error("cron/notifications: read3d echoue", error);
  }
  try {
    ({ daily, inactive } = await runWriteReminders(now, subscribedIds));
  } catch (error) {
    console.error("cron/notifications: write reminders echouent", error);
  }
  return { read24h, read3d, writeDaily: daily, writeInactive: inactive };
}
