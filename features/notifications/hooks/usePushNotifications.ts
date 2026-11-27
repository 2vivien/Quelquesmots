"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth";
import { disablePush, enablePush } from "@/lib/pwa/push-client";

/** État et actions des notifications push pour le lecteur connecté. */
export function usePushNotifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const statusKey = ["push-status", user?.id ?? "guest"] as const;

  const status = useQuery({
    queryKey: statusKey,
    queryFn: async () => {
      const response = await fetch("/api/push/status", { cache: "no-store" });
      if (!response.ok) return { enabled: false };
      return (await response.json()) as { enabled: boolean };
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

  async function sendTest(): Promise<boolean> {
    try {
      const response = await fetch("/api/push/test", { method: "POST" });
      if (!response.ok) throw new Error("Impossible d'envoyer la notification de test.");
      const data = (await response.json()) as { delivered: number };
      if (data.delivered > 0) toast.success("Notification de test envoyée !");
      else toast.error("Aucun appareil abonné trouvé.");
      return data.delivered > 0;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible d'envoyer la notification de test.");
      return false;
    }
  }

  return {
    enabled: status.data?.enabled ?? false,
    checked: Boolean(user) ? !status.isLoading : true,
    busy: toggle.isPending,
    turnOn: async () => { try { await toggle.mutateAsync(true); return { ok: true }; } catch { return { ok: false }; } },
    turnOff: async () => { try { await toggle.mutateAsync(false); return { ok: true }; } catch { return { ok: false }; } },
    sendTest,
  };
}
