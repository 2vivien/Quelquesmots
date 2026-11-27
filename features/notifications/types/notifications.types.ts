/** Catégorie d'une notification. */
export type NotificationKind =
  | "LIKE"
  | "COMMENT"
  | "REPLY"
  | "SHARE"
  | "MENTION"
  | "MODERATION"
  | "COMMENT_LIKE"
  | "FOLLOW"
  | "NEW_POST"
  | "READ_REMINDER_24H"
  | "READ_REMINDER_3D"
  | "WRITE_REMINDER"
  | "WRITE_INACTIVE";

/** Onglet de filtrage de l'écran Notifications. */
export type NotificationTab = "all" | "posts" | "mentions" | "interactions";

/** Élément de notification regroupé sur 1 heure. */
export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationKind;
  actorUsername: string;
  actorAvatarUrl: string;
  actorIds: string[];
  postId: string;
  commentId: string | null;
  postTitle: string;
  read: boolean;
  createdAt: string;
}

/** Contrat du service de notifications. */
export interface NotificationsService {
  list(userId: string): Promise<NotificationItem[]>;
  unreadCount(): Promise<number>;
  markRead(ids: string[]): Promise<void>;
}
