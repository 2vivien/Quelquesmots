"use client";

import { useFollow } from "@/features/interactions";

/** Bouton « Suivre en retour » branché sur le même hook que le bouton Suivre du profil. */
export function FollowBack({ targetUserId }: { targetUserId: string }) {
  const { following, isSelf, toggle, pending } = useFollow(targetUserId);
  if (isSelf) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending || following}
      aria-pressed={following}
      className="shrink-0 rounded-full border-[1.5px] border-bord bg-[#7C5CFF] px-3 py-1.5 text-[12px] font-bold text-white shadow-[2px_2px_0_0_var(--color-encre)] transition-transform active:scale-[0.97] disabled:opacity-60"
    >
      {following ? "Suivi" : "Suivre en retour"}
    </button>
  );
}
