"use client";

import { useState } from "react";
import { toast } from "sonner";

/** Télécharge l'export JSON des données personnelles depuis l'API authentifiée. */
export function useDataExport() {
  const [exporting, setExporting] = useState(false);

  async function download(): Promise<void> {
    setExporting(true);
    try {
      const response = await fetch("/api/settings/export", { cache: "no-store" });
      if (!response.ok) throw new Error("Export indisponible.");
      const blob = await response.blob();
      const filename = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1]
        ?? `quelques-mots-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      toast.success("Tes données ont été téléchargées.");
    } catch {
      toast.error("Impossible de télécharger tes données. Réessaie plus tard.");
    } finally {
      setExporting(false);
    }
  }

  return { exporting, download };
}
