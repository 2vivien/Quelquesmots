/**
 * Export des données personnelles du lecteur (RGPD) : profil, textes, commentaires,
 * notifications, favoris et réactions. Aucune donnée d'un autre compte n'est incluse.
 */
import { desc, eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import {
  authorProfiles,
  comments,
  notifications,
  postBookmarks,
  postReactions,
  posts,
  pushSubscriptions,
  users,
} from "@/db/schema";

export interface UserDataExport {
  application: string;
  exportedAt: string;
  profile: {
    id: string;
    username: string;
    email: string | null;
    firstName: string;
    lastName: string;
    bio: string;
    avatarUrl: string;
    defaultPublishAs: string;
    onboarded: boolean;
    createdAt: string;
  } | null;
  posts: Array<{
    id: string;
    title: string;
    excerpt: string;
    contentText: string;
    status: string;
    visibility: string;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  comments: Array<{ id: string; postId: string; body: string; createdAt: string }>;
  notifications: Array<{ type: string; postTitle: string; read: boolean; createdAt: string }>;
  bookmarks: Array<{ postId: string; createdAt: string }>;
  reactions: Array<{ postId: string; reaction: string; updatedAt: string }>;
  devices: { pushSubscriptions: number };
}

const iso = (value: Date | null): string | null => (value ? value.toISOString() : null);

/** Construit l'export complet d'un compte à partir de ses identifiants de session. */
export async function buildUserDataExport(userId: string): Promise<UserDataExport> {
  const db = getDatabase();

  const accountRows = await db
    .select({
      id: users.id,
      email: users.email,
      onboarded: users.onboarded,
      createdAt: users.createdAt,
      username: authorProfiles.username,
      firstName: authorProfiles.firstName,
      lastName: authorProfiles.lastName,
      bio: authorProfiles.bio,
      avatarUrl: authorProfiles.avatarUrl,
      defaultPublishAs: authorProfiles.defaultPublishAs,
    })
    .from(users)
    .leftJoin(authorProfiles, eq(authorProfiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);

  const account = accountRows[0];
  const postRows = await db.select().from(posts).where(eq(posts.authorId, userId)).orderBy(desc(posts.createdAt));
  const commentRows = await db.select().from(comments).where(eq(comments.authorId, userId)).orderBy(desc(comments.createdAt));
  const notificationRows = await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  const bookmarkRows = await db.select().from(postBookmarks).where(eq(postBookmarks.userId, userId));
  const reactionRows = await db.select().from(postReactions).where(eq(postReactions.userId, userId));
  const deviceRows = await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));

  return {
    application: "Quelques mots",
    exportedAt: new Date().toISOString(),
    profile: account
      ? {
          id: account.id,
          username: account.username ?? "",
          email: account.email ?? null,
          firstName: account.firstName ?? "",
          lastName: account.lastName ?? "",
          bio: account.bio ?? "",
          avatarUrl: account.avatarUrl ?? "",
          defaultPublishAs: account.defaultPublishAs ?? "USERNAME",
          onboarded: account.onboarded,
          createdAt: account.createdAt.toISOString(),
        }
      : null,
    posts: postRows.map((row) => ({
      id: row.id,
      title: row.title,
      excerpt: row.excerpt,
      contentText: row.contentText,
      status: row.status,
      visibility: row.visibility,
      publishedAt: iso(row.publishedAt),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    comments: commentRows.map((row) => ({
      id: row.id,
      postId: row.postId,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
    })),
    notifications: notificationRows.map((row) => ({
      type: row.type,
      postTitle: row.postTitle,
      read: Boolean(row.readAt),
      createdAt: row.createdAt.toISOString(),
    })),
    bookmarks: bookmarkRows.map((row) => ({ postId: row.postId, createdAt: row.createdAt.toISOString() })),
    reactions: reactionRows.map((row) => ({
      postId: row.postId,
      reaction: row.reaction,
      updatedAt: row.updatedAt.toISOString(),
    })),
    devices: { pushSubscriptions: deviceRows.length },
  };
}
