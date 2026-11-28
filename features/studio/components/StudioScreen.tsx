"use client";

import { useThemes } from "@/features/themes";
import { countGraphemes } from "@/lib/sanitize";
import { STUDIO_LIMITS } from "../schemas/publish.schema";
import { usePublish } from "../hooks/usePublish";
import { useStudioDraft } from "../hooks/useStudioDraft";
import { useStudioStore } from "../stores/studio.store";
import { CharCounter } from "./CharCounter";
import { EditorSurface } from "./EditorSurface";
import { PreviewPane } from "./PreviewPane";
import { PublishDialog } from "./PublishDialog";
import { StudioHeader } from "./StudioHeader";
import { ThemePicker } from "./ThemePicker";
import { TitleField } from "./TitleField";
import { VisibilitySelect } from "./VisibilitySelect";

/** Écran complet du Studio d'écriture (tags unifiés avec les thèmes). */
export function StudioScreen({ draftId }: { draftId?: string }) {
  const store = useStudioStore();
  const { data: themes = [] } = useThemes();
  const { saveNow, applyDoc } = useStudioDraft(draftId);
  const { publishing, publish } = usePublish(saveNow);
  const ready = store.loadStatus === "ready";
  const editing = store.mode === "edit";
  const bodyLength = countGraphemes(store.contentText);
  const canPublish = ready && store.title.trim().length >= 3 && bodyLength >= 20 && bodyLength <= STUDIO_LIMITS.BODY_MAX && store.themeIds.length >= 1 && store.themeIds.length <= 5;

  return (
    <div className="mx-auto max-w-[720px] space-y-6">
      <StudioHeader
        saveStatus={store.saveStatus}
        previewOpen={store.previewOpen}
        canPublish={canPublish}
        editing={editing}
        viewHref={store.draftId ? `/mots/${store.draftId}` : "/"}
        onSave={() => void saveNow()}
        onTogglePreview={() => store.setField("previewOpen", !store.previewOpen)}
        onOpenPublish={() => store.setField("publishOpen", true)}
      />
      {editing ? (
        <p className="rounded-2xl border-2 border-encre bg-ciel px-4 py-2.5 text-[13px] font-semibold text-encre shadow-[2px_2px_0_0_var(--color-ink-jar)]">
          Vous modifiez un texte déjà publié. Les changements sont enregistrés automatiquement, sans nouvelle notification.
        </p>
      ) : null}
      {store.previewOpen ? (
        <PreviewPane title={store.title} contentJson={store.contentJson} tags={store.themeIds.map((id) => themes.find((t) => t.id === id)?.name ?? id)} />
      ) : (
        <div className="space-y-6 rounded-[16px] border border-bord bg-carte p-6 sm:p-8">
          <TitleField value={store.title} onChange={(v) => store.setField("title", v)} />
          <EditorSurface content={store.contentJson} onUpdate={applyDoc} ready={ready} />
          <div className="space-y-4 border-t border-bord pt-4">
            <ThemePicker selected={store.themeIds} onChange={(v) => store.setField("themeIds", v)} />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <VisibilitySelect value={store.visibility} onChange={(v) => store.setField("visibility", v)} />
              <CharCounter length={countGraphemes(store.contentText)} />
            </div>
          </div>
        </div>
      )}
      {!editing ? (
        <PublishDialog open={store.publishOpen} title={store.title} publishing={publishing} onCancel={() => store.setField("publishOpen", false)} onConfirm={() => void publish()} />
      ) : null}
    </div>
  );
}
