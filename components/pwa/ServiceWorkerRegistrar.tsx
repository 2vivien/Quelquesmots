"use client";

import { useEffect } from "react";
import { useUnreadNotificationCount } from "@/features/notifications";
import { registerServiceWorker, setAppBadgeCount } from "@/lib/pwa/push-client";

/**
 * Enregistre le service worker en production et synchronise le badge de l'icône
 * avec le nombre de notifications non lues (1 → 99, 0 = badge effacé).
 */
export function ServiceWorkerRegistrar() {
  const { unreadCount } = useUnreadNotificationCount();

  useEffect(() => {
    if (process.env.NODE_ENV === "production") void registerServiceWorker();
  }, []);

  useEffect(() => {
    setAppBadgeCount(unreadCount);
  }, [unreadCount]);

  useEffect(() => () => setAppBadgeCount(0), []);

  return null;
}
