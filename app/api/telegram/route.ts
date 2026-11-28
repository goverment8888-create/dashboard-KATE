import { NextResponse } from "next/server";
import { updateState } from "@/lib/store";
import { sameSecret } from "@/lib/bearer";
import { today } from "@/lib/dates";
import { weekStart } from "@/lib/week";
import { parseCounts, tgCode, tgSend } from "@/lib/tg";
import type { DailyReport, TgMessage } from "@/lib/types";

// Webhook del bot Telegram.
// Salva i messaggi che il bot riceve (chat private con il bot e gruppi dove è amministratore) e gestisce:
//   /start CODICE      collega l'account Telegram al membro della dashboard
//   /report ...        report di oggi, es. "/report contatti 5 incontri 2 presentazioni 1 partner 0"
//   /obiettivi ...     obiettivi della settimana, es. "/obiettivi contatti 30 inviti 10 incontri 5 presentazioni 3 partner 1"
type TgUser = { id: number; first_name?: string; last_name?: string; username?: string };
type TgMsg = { message_id: number; date: number; text?: string; caption?: string; chat: { id: number; type: string; title?: string; first_name?: string; last_name?: string }; from?: TgUser; sender_chat?: { title?: string } };

const HELP = [
  "Comandi:",
  "/report contatti 5 followup 3 incontri 2 presentazioni 1 guestpass 1 partner 0 nota: testo",
  "/obiettivi contatti 30 inviti 10 incontri 5 presentazioni 3 partner 1",
  "Scrivi solo i numeri che hai: quelli che mancano restano a 0 nel report.",
].join("\n");

export async function POST(req: Request) {
  if (!sameSecret(process.env.TELEGRAM_WEBHOOK_SECRET, req.headers.get("x-telegram-bot-api-secret-token"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const u = (await req.json().catch(() => null)) as { message?: TgMsg; edited_message?: TgMsg; channel_post?: TgMsg } | null;
  const m = u?.message || u?.edited_message || u?.channel_post;
  const text = (m?.text ?? m?.caption ?? "").trim();
  if (!m || !text) return NextResponse.json({ ok: true });
  const who = m.from ? [m.from.first_name, m.from.last_name].filter(Boolean).join(" ") || m.from.username || String(m.from.id) : m.sender_chat?.title || "";
  const msg: TgMessage = {
    id: `${m.chat.id}:${m.message_id}`,
    chatId: m.chat.id,
    chatTitle: m.chat.title || [m.chat.first_name, m.chat.last_name].filter(Boolean).join(" ") || String(m.chat.id),
    chatType: m.chat.type,
    from: who,
    fromId: m.from?.id ?? null,
    date: new Date(m.date * 1000).toISOString(),
    text: text.slice(0, 4000),
  };
  const cmd = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  const name = cmd?.[1].toLowerCase();
  const arg = cmd?.[2]?.trim() ?? "";

  const reply = await updateState((s) => {
    s.telegram = [...(s.telegram ?? []).filter((x) => x.id !== msg.id), msg].slice(-500);
    if (!cmd || !m.from) return null;
    const member = s.members.find((x) => x.telegramId === m.from!.id);

    if (name === "start" || name === "collega") {
      if (!arg) return member ? `Sei collegato come ${member.name}.\n\n${HELP}` : "Ciao! Per collegarti scrivi /start seguito dal tuo codice personale (te lo dà Katryn).";
      const target = s.members.find((x) => x.active && tgCode(x.id) === arg.toUpperCase());
      if (!target) return "Codice non valido. Controlla il codice che ti ha dato Katryn.";
      for (const x of s.members) if (x.telegramId === m.from.id) x.telegramId = null;
      target.telegramId = m.from.id;
      target.telegramName = who;
      return `Collegato: ${target.name}.\n\n${HELP}`;
    }
    if (name === "aiuto" || name === "help") return HELP;
    if (!member) return name === "report" || name === "obiettivi" ? "Prima collegati con /start CODICE (il codice te lo dà Katryn)." : null;

    if (name === "report") {
      const c = parseCounts(arg);
      if (!Object.keys(c).length) return `Non ho trovato numeri nel report.\n\n${HELP}`;
      const note = arg.match(/nota\s*:\s*([\s\S]+)$/i)?.[1]?.trim().slice(0, 1000) || null;
      const date = today();
      const r: DailyReport = { memberId: member.id, date, contatti: c.contatti ?? 0, followup: c.followup ?? 0, presentazioni: c.presentazioni ?? 0, guestPass: c.guestPass ?? 0, iscrizioni: c.iscrizioni ?? 0, incontri: c.incontri ?? 0, note, source: "telegram" };
      s.reports = [...s.reports.filter((x) => !(x.memberId === member.id && x.date === date)), r];
      return `Report di oggi salvato ✓\nContatti ${r.contatti} · Follow-up ${r.followup} · Incontri ${r.incontri} · Presentazioni ${r.presentazioni} · Guest pass ${r.guestPass} · Partner ${r.iscrizioni}`;
    }
    if (name === "obiettivi") {
      const c = parseCounts(arg);
      if (!Object.keys(c).length) return `Non ho trovato numeri negli obiettivi.\n\n${HELP}`;
      const week = weekStart(today());
      const formazione = arg.match(/formazione\s*:\s*([\s\S]+)$/i)?.[1]?.trim().slice(0, 500) || null;
      s.goals = [...(s.goals ?? []).filter((g) => !(g.memberId === member.id && g.week === week)), { memberId: member.id, week, contatti: c.contatti, inviti: c.inviti, incontri: c.incontri, presentazioni: c.presentazioni, partner: c.iscrizioni, formazione, setAt: new Date().toISOString(), source: "telegram" }];
      return `Obiettivi della settimana salvati ✓ (da lunedì ${week})`;
    }
    return null;
  });
  if (reply) await tgSend(m.chat.id, reply);
  return NextResponse.json({ ok: true });
}
