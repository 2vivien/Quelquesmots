import { NextResponse } from "next/server";
import { PRIVATE_NO_STORE, jsonError } from "@/lib/server/http";
import { isPushConfigured } from "@/lib/server/push";

/** Clé publique VAPID nécessaire à `pushManager.subscribe()` côté navigateur. */
export function GET() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!isPushConfigured() || !publicKey) {
    return jsonError(503, "INTERNAL", "Les notifications push ne sont pas configurées sur ce serveur.");
  }
  return NextResponse.json({ publicKey }, { headers: PRIVATE_NO_STORE });
}
