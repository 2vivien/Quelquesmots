"use client";

/** Utilitaires navigateur pour la PWA : SW, abonnement Web Push et badge d'icône. */

export function isPushSupported(): boolean {
  return typeof window !== "undefined"
    && "serviceWorker" in navigator
    && "PushManager" in window
    && typeof Notification !== "undefined";
}

/** Convertit une clé VAPID base64url en BufferSource pour `pushManager.subscribe`. */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch (error) {
    console.error("Enregistrement du service worker impossible", error);
    return null;
  }
}

export interface PushResult {
  ok: boolean;
  error?: string;
}

/** Demande l'autorisation, s'abonne au push serveur et enregistre l'abonnement en base. */
export async function enablePush(): Promise<PushResult> {
  if (!isPushSupported()) {
    return { ok: false, error: "Ce navigateur ne prend pas en charge les notifications push." };
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { ok: false, error: "Autorisation refusée. Tu pourras la réactiver dans les paramètres." };
    }
    const registration = await registerServiceWorker();
    if (!registration) return { ok: false, error: "Le service worker n'a pas pu démarrer." };
    await navigator.serviceWorker.ready;

    const keyResponse = await fetch("/api/push/vapid", { cache: "no-store" });
    if (!keyResponse.ok) return { ok: false, error: "Les notifications ne sont pas configurées sur ce serveur." };
    const { publicKey } = (await keyResponse.json()) as { publicKey: string };

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, error: "Abonnement push incomplet." };
    }
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } }),
    });
    if (!response.ok) return { ok: false, error: "Impossible d'enregistrer ton appareil. Réessaie." };
    return { ok: true };
  } catch (error) {
    console.error("Activation des notifications impossible", error);
    return { ok: false, error: "Une erreur est survenue. Réessaie dans un instant." };
  }
}

/** Désactive les notifications sur cet appareil et supprime l'abonnement serveur. */
export async function disablePush(): Promise<PushResult> {
  if (!isPushSupported()) return { ok: true };
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      await subscription.unsubscribe();
    }
    return { ok: true };
  } catch (error) {
    console.error("Désactivation des notifications impossible", error);
    return { ok: false, error: "Impossible de désactiver les notifications." };
  }
}

type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/**
 * Badge de l'icône (Windows/macOS/ChromeOS, iOS 16.4+ installé, Safari 17 macOS).
 * On passe le vrai compteur : le système affiche « 99+ » au-delà de 99.
 * Si on plafonnait à 99 soi-même, le « + » n'apparaîtrait jamais.
 * Android n'affiche pas de chiffre (juste un point lié aux notifications).
 */
export function setAppBadgeCount(count: number): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as BadgeNavigator;
  const value = Math.max(0, Math.floor(count));
  const task = value === 0 ? nav.clearAppBadge?.() : nav.setAppBadge?.(value);
  void task?.catch(() => {});
}
