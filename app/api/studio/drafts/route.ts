import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import {
  listDrafts,
  upsertDraft,
  findUserById,
  getPostById,
  getSettings,
  countDraftsByAuthor,
} from "@/lib/server/repository";
import { badRequest, notFound, parseJsonBody, rateLimit } from "@/lib/server/http";
import { draftUpsertSchema } from "@/lib/server/schemas";
import { countGraphemes, extractPlainText, sanitizeTiptapDoc } from "@/lib/sanitize";
import type { TiptapDoc } from "@/types";

/** Brouillons de l'auteur connecté. */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ drafts: await listDrafts(auth.user.id) });
}

/** Crée ou met à jour un brouillon (auteur dérivé de la session, contenu assaini). */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const limited = await rateLimit(`draft:${auth.user.id}`, 30, 60_000, true);
  if (limited) return limited;
  const body = await parseJsonBody(req, draftUpsertSchema);
  if (!body.ok) return body.response;
  const draftCount = await countDraftsByAuthor(auth.user.id);
  if (!body.data.id && draftCount >= 50) {
    return badRequest("Limite de 50 brouillons atteinte. Supprimez-en un avant de continuer.");
  }

  // Modifier un texte publié : mêmes limites qu'à la publication, sans changer son statut.
  if (body.data.id) {
    const existing = await getPostById(body.data.id);
    if (existing?.status === "PUBLISHED") {
      const settings = await getSettings();
      const titleLength = countGraphemes(body.data.title ?? existing.title);
      const bodyLength = countGraphemes(body.data.contentText ?? existing.contentText);
      const themeCount = (body.data.themeIds ?? existing.themeIds).length;
      if (titleLength < 3 || titleLength > 120) return badRequest("Le titre doit contenir entre 3 et 120 caractères.");
      if (bodyLength < settings.minChars) return badRequest(`Votre texte doit contenir au moins ${settings.minChars} caractères.`);
      if (bodyLength > settings.maxChars) return badRequest(`Votre texte dépasse la limite de ${settings.maxChars} caractères.`);
      if (themeCount < 1 || themeCount > settings.maxTags) return badRequest(`Choisissez entre 1 et ${settings.maxTags} thèmes.`);
    }
  }

  const author = await findUserById(auth.user.id) ?? auth.user;
  const cleanJson =
    body.data.contentJson && typeof body.data.contentJson === "object"
      ? sanitizeTiptapDoc(body.data.contentJson as TiptapDoc)
      : undefined;
  const contentText =
    body.data.contentText ?? (cleanJson ? extractPlainText(cleanJson) : undefined);
  let saved;
  try {
    saved = await upsertDraft({
      id: body.data.id,
      authorId: auth.user.id,
      authorUsername: author.username,
      authorFirstName: author.firstName,
      authorLastName: author.lastName,
      authorAvatarUrl: author.avatarUrl,
      publishAs: body.data.publishAs,
      title: body.data.title,
      excerpt: body.data.excerpt ?? (contentText ? contentText.slice(0, 140) : undefined),
      contentJson: cleanJson,
      contentText,
      visibility: body.data.visibility,
      themeIds: body.data.themeIds,
      tagIds: body.data.tagIds,
      heroImageUrl: body.data.heroImageUrl,
      commentsEnabled: body.data.commentsEnabled,
    });
  } catch (error) {
    return badRequest(error instanceof Error ? error.message : "Enregistrement impossible.");
  }
  if (!saved) return notFound("Texte introuvable.");
  return NextResponse.json({ draft: saved });
}
