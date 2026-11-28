import { NextResponse } from "next/server";
import { loadState, updateState } from "@/lib/store";
import { sameSecret } from "@/lib/bearer";
import { today } from "@/lib/dates";
import { weekStart } from "@/lib/week";
import { tgSend } from "@/lib/tg";

// Promemoria automatici del bot ai membri collegati a Telegram.
// Chiamato da Vercel Cron (vercel.json). Non manda niente finché Katryn non li attiva dalla pagina «Riunione».
//   ?kind=report    sera: a chi non ha ancora mandato il report di oggi
//   ?kind=obiettivi lunedì: a chi non ha ancora gli obiettivi della settimana
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!sameSecret(process.env.CRON_SECRET, got)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") === "obiettivi" ? "obiettivi" : "report";
  const s = await loadState();
  if (!s.remindersEnabled) return NextResponse.json({ ok: true, skipped: "promemoria spenti" });
  const date = today();
  const week = weekStart(date);
  const bot = s.botUsername ? `@${s.botUsername}` : "il bot";
  const targets = s.members.filter((m) => m.active && m.role === "member" && m.telegramId).filter((m) =>
    kind === "report" ? !s.reports.some((r) => r.memberId === m.id && r.date === date) : !(s.goals ?? []).some((g) => g.memberId === m.id && g.week === week),
  );
  for (const m of targets) {
    const first = m.name.split(/\s+/)[0];
    const text =
      kind === "report"
        ? `Ciao ${first}! 🌟 Il report di oggi non è ancora arrivato. Bastano 30 secondi:\n/report contatti … followup … incontri … presentazioni … partner …\n\nПривет! Отчёт за сегодня ещё не пришёл. Это 30 секунд: /report …`
        : `Buon lunedì ${first}! ☀️ Quali sono i tuoi obiettivi di questa settimana?\n/obiettivi contatti … inviti … incontri … presentazioni … partner …\n\nДоброго понедельника! Какие цели на эту неделю? /obiettivi …`;
    await tgSend(m.telegramId!, text);
  }
  await updateState((st) => {
    st.remindersLog = [...(st.remindersLog ?? []), { at: new Date().toISOString(), kind, sent: targets.length }].slice(-60);
  });
  return NextResponse.json({ ok: true, kind, sent: targets.length, via: bot });
}
