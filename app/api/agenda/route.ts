import { NextResponse } from "next/server";
import { updateState } from "@/lib/store";
import { bearerOk } from "@/lib/bearer";
import type { Agenda } from "@/lib/types";

// Riceve dallo script Google «Phoenix Dashboard Agenda» gli eventi del calendario e le email con Zoom/inviti.
export async function POST(req: Request) {
  if (!bearerOk(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: Agenda;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!Array.isArray(body?.events) || !Array.isArray(body?.emails)) return NextResponse.json({ error: "events/emails mancanti" }, { status: 400 });
  const agenda: Agenda = {
    syncedAt: body.syncedAt || new Date().toISOString(),
    timeZone: body.timeZone,
    events: body.events.slice(0, 300),
    emails: body.emails.slice(0, 100),
    inbox: body.inbox,
  };
  await updateState((s) => {
    s.agenda = agenda;
  });
  return NextResponse.json({ ok: true, events: agenda.events.length, emails: agenda.emails.length });
}
