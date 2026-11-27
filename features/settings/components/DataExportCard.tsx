"use client";

import { Download, FileJson2 } from "lucide-react";
import { useDataExport } from "../hooks/useDataExport";

/** Carte « télécharger mes données » — placée juste avant la zone rouge. */
export function DataExportCard() {
  const { exporting, download } = useDataExport();

  return (
    <section className="overflow-hidden rounded-[28px] border-[3px] border-encre bg-carte shadow-[8px_8px_0_0_var(--color-ink-jar)]">
      <div className="flex items-center gap-3 border-b-[3px] border-encre bg-lime px-6 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border-[2.5px] border-encre bg-carte">
          <Download size={18} strokeWidth={2.5} aria-hidden="true" className="text-encre" />
        </span>
        <h2 className="font-display text-[17px] uppercase leading-none tracking-wide text-encre">
          Tes données, à toi
        </h2>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border-2 border-encre bg-ivoire px-2.5 py-1 text-[10px] font-black tracking-wide text-encre shadow-[2px_2px_0_0_var(--color-ink-jar)]">
          <FileJson2 size={12} aria-hidden="true" /> JSON
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <p className="max-w-[46ch] text-[13px] leading-snug text-encre/85">
          Emporte ton profil, tes textes (même les brouillons), tes commentaires et tes notifications.
          Un seul fichier, lisible partout — avant de changer de compte ou de supprimer le tien.
        </p>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void download()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-[2px] border-encre bg-jaune px-5 text-sm font-extrabold text-encre shadow-[3px_3px_0_0_var(--color-ink-jar)] transition hover:-translate-y-0.5 hover:bg-beurre active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={16} strokeWidth={2.5} aria-hidden="true" />
          {exporting ? "Préparation…" : "Télécharger mes données"}
        </button>
      </div>
    </section>
  );
}
