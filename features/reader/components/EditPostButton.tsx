"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { useAuth } from "@/features/auth";

interface EditPostButtonProps {
  postId: string;
  postAuthorId: string;
}

/** Lien « Modifier ce texte » visible uniquement pour l'auteur du texte. */
export function EditPostButton({ postId, postAuthorId }: EditPostButtonProps) {
  const { user } = useAuth();
  if (!user || user.id !== postAuthorId) return null;

  return (
    <Link
      href={`/studio/${postId}`}
      aria-label="Modifier ce texte"
      title="Modifier ce texte"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-bord bg-carte text-muted transition-colors hover:border-encre hover:bg-jaune hover:text-encre"
    >
      <Pencil size={16} strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}
