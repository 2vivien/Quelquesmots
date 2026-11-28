"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth";
import { enablePush } from "@/lib/pwa/push-client";
import { PushPromptCard } from "./PushPromptCard";

const STORAGE_KEY = "qm_push_prompt_dismissed_at";
const DELAY_MS = 2_500;
const RETRY_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Popup d'acceptation des notifications, proposée une fois aux lecteurs connectés.
 * Montée sur la page d'accueil (pas dans le provider global) pour ne pas interrompre
 * les navigations App Router. « Plus tard » est mémorisé 7 jours.
 */
export function PushPermissionPrompt() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const userId = user?.id ?? null;
  const onReadingPage = pathname?.startsWith("/mots/") ?? false;

  useEffect(() => {
    if (!userId || onReadingPage) return;
    if (typeof window === "undefined" || typeof Notification === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission !== "default") return;
    const dismissed = Number(window.localStorage.getItem(STORAGE_KEY) ?? 0);
    if (Number.isFinite(dismissed) && Date.now() - dismissed < RETRY_MS) return;

    const timer = window.setTimeout(() => setVisible(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [userId, onReadingPage]);

  function dismiss() {
    window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
    setVisible(false);
  }

  async function accept() {
    setBusy(true);
    try {
      const result = await enablePush();
      if (result.ok) toast.success("Notifications activées. Tu ne manqueras plus un mot.");
      else toast.error(result.error ?? "Activation impossible.");
    } finally {
      setBusy(false);
      dismiss();
    }
  }

  const show = visible && Boolean(userId) && !onReadingPage;
  if (!show) return null;
  return <PushPromptCard busy={busy} onAccept={() => void accept()} onDismiss={dismiss} />;
}
