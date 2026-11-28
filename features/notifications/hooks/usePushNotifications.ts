"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth";
import { disablePush, enablePush, isPushSupported } from "@/lib/pwa/push-client";

interface PushStatus {
  enabled: boolean;
  devices: number;
  configured: boolean;
}

/** État et actions des notifications push pour le lecteur connecté. */
export function usePushNotifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [testBusy, setTestBusy] = useState(false);
  const statusKey = ["push-status", user?.id ?? "guest"] as const;

  const status = useQuery({
    queryKey: statusKey,
    queryFn: async () => {
      const response = await fetch("/api/push/status", { cache: "no-store" });
      if (!response.ok) return { enabled: false, devices: 0, configured: false };
      return (await response.json()) as PushStatus;
    },
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const toggle = useMutation({
    mutationFn: async (next: boolean) => {
      const result = next ? await enablePush() : await disablePush();
      if (!result.ok) throw new Error(result.error ?? "Action impossible.");
      return next;
    },
    onSuccess: (next) => {
      toast.success(next ? "Notifications activées. Tu ne manqueras plus un mot." : "Notifications désactivées sur cet appareil.");
      void qc.invalidateQueries({ queryKey: statusKey });
    },
    onError: (error) => toast.error(error.message),
  });

  /** Vérifie la chaîne complète avant d'envoyer quoi que ce soit au lecteur. */
  async function sendTest(): Promise<boolean> {
    setTestBusy(true);
    try {
      if (!isPushSupported() || typeof Notification === "undefined") {
        toast.error("Ce navigateur ne prend pas en charge les notifications push.");
        return false;
      }
      if (Notification.permission !== "granted") {
        toast.error("Autorisation non accordée. Active d'abord les notifications.");
        return false;
      }
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) {
        toast.error("Aucun abonnement sur cet appareil. Active d'abord les notifications.");
        return false;
      }
      const response = await fetch("/api/push/status", { cache: "no-store" });
      if (!response.ok) {
        toast.error("Impossible de vérifier l'état du serveur de notifications.");
        return false;
      }
      const fresh = (await response.json()) as PushStatus;
      if (!fresh.configured) {
        toast.error("Serveur non configuré : clés VAPID absentes.");
        return false;
      }
      if (!fresh.enabled) {
        toast.error("Abonnement introuvable côté serveur. Réactive les notifications.");
        return false;
      }

      const sent = await fetch("/api/push/test", { method: "POST" });
      if (!sent.ok) {
        toast.error("Envoi impossible. Réessaie dans un instant.");
        return false;
      }
      const data = (await sent.json()) as { delivered: number };
      if (data.delivered > 0) toast.success(`Notification de test reçue sur ${data.delivered} appareil(s).`);
      else toast.error("Serveur prêt mais aucun envoi effectué : vérifie ton abonnement.");
      return data.delivered > 0;
    } catch {
      toast.error("Vérification impossible. Réessaie plus tard.");
      return false;
    } finally {
      setTestBusy(false);
    }
  }

  return {
    enabled: status.data?.enabled ?? false,
    checked: Boolean(user) ? !status.isLoading : true,
    busy: toggle.isPending,
    testBusy,
    turnOn: async () => { try { await toggle.mutateAsync(true); return { ok: true }; } catch { return { ok: false }; } },
    turnOff: async () => { try { await toggle.mutateAsync(false); return { ok: true }; } catch { return { ok: false }; } },
    sendTest,
  };
}
