"use client";

import { Download, Monitor, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";
import { useAppInstall } from "../hooks/useAppInstall";

/** Section « installer l'application » : prompt natif ou instructions par appareil. */
export function InstallAppCard() {
  const { canInstall, install } = useAppInstall();

  async function handleInstall() {
    const result = await install();
    if (result === "accepted") toast.success("Quelques mots est installé !");
    else if (result === "dismissed") toast.error("Installation annulée. Tu pourras réessayer ici.");
    else toast.error("Installe l'app depuis le menu de ton navigateur (étapes ci-dessous).");
  }

  return (
    <section className="overflow-hidden rounded-[28px] border-[3px] border-encre bg-carte shadow-[8px_8px_0_0_var(--color-ink-jar)]">
      <div className="flex items-center gap-3 border-b-[3px] border-encre bg-ciel px-6 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border-[2.5px] border-encre bg-carte">
          <Download size={18} strokeWidth={2.5} aria-hidden="true" className="text-encre" />
        </span>
        <h2 className="font-display text-[17px] uppercase leading-none tracking-wide text-encre">
          Installer l&apos;application
        </h2>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border-2 border-encre bg-ivoire px-2.5 py-1 text-[10px] font-black tracking-wide text-encre shadow-[2px_2px_0_0_var(--color-ink-jar)]">
          PWA
        </span>
      </div>
      <div className="space-y-4 px-6 py-5">
        <p className="max-w-[52ch] text-[13px] leading-snug text-encre/85">
          Emporte Quelques mots sur ton téléphone, ta tablette ou ton ordinateur. L&apos;appli
          s&apos;ouvre comme une vraie application et garde les textes déjà lus hors connexion.
        </p>

        {canInstall ? (
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-[2px] border-encre bg-jaune px-5 text-sm font-extrabold text-encre shadow-[3px_3px_0_0_var(--color-ink-jar)] transition hover:-translate-y-0.5 hover:bg-beurre active:translate-y-0"
          >
            <Download size={16} strokeWidth={2.5} aria-hidden="true" />
            Installer Quelques mots
          </button>
        ) : null}

        <details className="group rounded-2xl border-2 border-encre bg-ivoire p-3 shadow-[2px_2px_0_0_var(--color-ink-jar)]">
          <summary className="cursor-pointer list-none text-[13px] font-extrabold text-encre marker:hidden">
            Comment installer selon ton appareil ? <span className="align-middle">▾</span>
          </summary>
          <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted">
            <li className="flex gap-2"><Smartphone size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span><strong className="text-encre">iPhone / iPad :</strong> ouvre avec Safari → bouton Partager → « Sur l&apos;écran d&apos;accueil ».</span></li>
            <li className="flex gap-2"><Tablet size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span><strong className="text-encre">Android :</strong> ouvre avec Chrome → menu ⋮ → « Installer l&apos;application ».</span></li>
            <li className="flex gap-2"><Monitor size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span><strong className="text-encre">PC :</strong> dans Chrome ou Edge, clique sur l&apos;icône d&apos;installation à droite de la barre d&apos;adresse.</span></li>
          </ul>
        </details>
      </div>
    </section>
  );
}
