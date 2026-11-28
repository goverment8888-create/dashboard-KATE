import { NextResponse } from "next/server";
import { updateState } from "@/lib/store";
import { sameSecret } from "@/lib/bearer";
import type { TgMessage } from "@/lib/types";

// Webhook del bot Telegram: salva i messaggi che il bot riceve (chat private con il bot e gruppi dove è amministratore).
type TgUser = { id: number; first_name?: string; last_name?: string; username?: string };
type TgMsg = { message_id: number; date: number; text?: string; caption?: string; chat: { id: number; type: string; title?: string; first_name?: string; last_name?: string }; from?: TgUser; sender_chat?: { title?: string } };

export async function POST(req: Request) {
  if (!sameSecret(process.env.TELEGRAM_WEBHOOK_SECRET, req.headers.get("x-telegram-bot-api-secret-token"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const u = (await req.json().catch(() => null)) as { message?: TgMsg; edited_message?: TgMsg; channel_post?: TgMsg } | null;
  const m = u?.message || u?.edited_message || u?.channel_post;
  const text = m?.text ?? m?.caption;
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
  await updateState((s) => {
    const list = (s.telegram ?? []).filter((x) => x.id !== msg.id);
    s.telegram = [...list, msg].slice(-500);
  });
  return NextResponse.json({ ok: true });
}
