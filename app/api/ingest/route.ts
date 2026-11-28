import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { updateState } from "@/lib/store";
import { today } from "@/lib/dates";
import type { LeaderSnapshot, TeamMemberMwr } from "@/lib/types";

function authorized(req: Request) {
  const token = process.env.INGEST_TOKEN;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || !got) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: { snapshots?: (LeaderSnapshot & { memberId?: string })[]; team?: TeamMemberMwr[]; syncedAt?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const leader = body.snapshots?.[0];
  const team = Array.isArray(body.team) ? body.team.filter((m) => m && typeof m.username === "string").slice(0, 2000) : null;
  const res = await updateState((s) => {
    if (leader) {
      const { memberId: _m, ...snap } = leader;
      const L = { ...s.leader, ...snap, date: snap.date || today() } as LeaderSnapshot;
      s.leader = L;
      s.leaderHistory = [...s.leaderHistory.filter((h) => h.date !== L.date), L].slice(-120);
    }
    if (team) {
      s.team = team;
      s.teamSyncedAt = body.syncedAt || new Date().toISOString();
    }
    return { team: s.team.length, leader: !!s.leader };
  });
  return NextResponse.json({ ok: true, ...res });
}
