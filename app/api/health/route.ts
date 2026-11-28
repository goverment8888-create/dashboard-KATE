import { NextResponse } from "next/server";
import { loadState, storageKind } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await loadState();
  return NextResponse.json({ ok: true, storage: storageKind(), members: s.members.length, team: s.team.length, teamSyncedAt: s.teamSyncedAt });
}
