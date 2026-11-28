"use client";

import Image from "next/image";
import { BellRing, X } from "lucide-react";

interface PushPromptCardProps {
  busy: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}

/** Carte néo-brutaliste de la popup d'acceptation des notifications. */
export function PushPromptCard({ busy, onAccept, onDismiss }: PushPromptCardProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-jar/40 p-3 backdrop-blur-[2px] sm:items-center sm:p-6" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="push-prompt-title"
        className="carte relative w-full max-w-[420px] overflow-hidden bg-carte p-6 shadow-[6px_6px_0_0_var(--color-encre)] sm:p-7"
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-bord bg-ivoire text-encre transition hover:bg-pilule"
        >
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-encre bg-jaune shadow-[3px_3px_0_0_var(--color-encre)]">
            <Image src="/icons/feather-source.png" alt="" width={26} height={32} aria-hidden="true" />
            <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-encre bg-rose-p">
              <BellRing size={13} strokeWidth={2.5} aria-hidden="true" />
            </span>
          </div>
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-muted">Quelques mots</span>
        </div>

        <h2 id="push-prompt-title" className="font-display text-[24px] uppercase leading-[0.95] tracking-tight text-encre sm:text-[28px]">
          Ne manquez plus un mot
        </h2>
        <p className="mt-3 font-serif text-[15px] leading-relaxed text-encre/85">
          Recevez les nouveaux textes dès leur publication, et de petits rappels pour lire ou écrire.
          Vous pouvez désactiver ça à tout moment dans les paramètres.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row-reverse">
          <button type="button" disabled={busy} onClick={onAccept} className="btn-jaune w-full justify-center disabled:opacity-60">
            {busy ? "Activation…" : "Activer les notifications"}
          </button>
          <button type="button" onClick={onDismiss} className="btn-fantome w-full justify-center">
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}
