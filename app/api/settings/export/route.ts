import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { buildUserDataExport } from "@/lib/server/data-export";
import { PRIVATE_NO_STORE, rateLimit } from "@/lib/server/http";

/** Télécharge l'ensemble des données du lecteur connecté au format JSON. */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if (!auth.ok) return auth.response;
  const limited = await rateLimit(`data-export:${auth.user.id}`, 5, 60_000);
  if (limited) return limited;

  const data = await buildUserDataExport(auth.user.id);
  const date = new Date().toISOString().slice(0, 10);
  return NextResponse.json(data, {
    headers: {
      ...PRIVATE_NO_STORE,
      "Content-Disposition": `attachment; filename="quelques-mots-${date}.json"`,
    },
  });
}
