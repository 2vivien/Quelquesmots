"use client";

import { BellOff, BellRing, Send } from "lucide-react";
import { useAuth } from "@/features/auth";
import { usePushNotifications } from "@/features/notifications";

/** Carte des préférences push dans les paramètres (activation, test, désactivation). */
export function NotificationSettings() {
  const { user } = useAuth();
  const { enabled, checked, busy, testBusy, turnOn, turnOff, sendTest } = usePushNotifications();

  if (!user || !checked) return null;

  return (
    <section className="carte space-y-4 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-encre bg-jaune shadow-[2px_2px_0_0_var(--color-encre)]">
          <BellRing size={19} strokeWidth={2.25} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[17px] uppercase tracking-tight text-encre">Notifications</h2>
            <span className={`rounded-full border-[1.5px] border-encre px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${enabled ? "bg-teal" : "bg-pilule"}`}>
              {enabled ? "Activées" : "Désactivées"}
            </span>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Nouveaux textes, rappels de lecture à 24 h et 3 jours, et encouragement à écrire.
            Sur iPhone, ajoute Quelques mots à l&apos;écran d&apos;accueil (iOS 16.4 ou plus).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {enabled ? (
          <>
            <button type="button" disabled={busy || testBusy} onClick={() => void sendTest()} className="btn-jaune !min-h-[40px] !px-4 !text-[13px] disabled:opacity-60">
              <Send size={15} aria-hidden="true" /> {testBusy ? "Vérification…" : "Envoyer un test"}
            </button>
            <button type="button" disabled={busy} onClick={() => void turnOff()} className="btn-fantome !min-h-[40px] !px-4 !text-[13px] disabled:opacity-60">
              <BellOff size={15} aria-hidden="true" /> Désactiver
            </button>
          </>
        ) : (
          <button type="button" disabled={busy} onClick={() => void turnOn()} className="btn-jaune !min-h-[40px] !px-4 !text-[13px] disabled:opacity-60">
            <BellRing size={15} aria-hidden="true" /> {busy ? "Activation…" : "Activer les notifications"}
          </button>
        )}
      </div>
      <p className="text-[12px] leading-relaxed text-muted">
        Le test n&apos;est envoyé qu&apos;après vérification de l&apos;autorisation, de l&apos;abonnement
        et de la configuration du serveur — aucun texte n&apos;est publié ni modifié.
      </p>
    </section>
  );
}
