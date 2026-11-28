import { NextResponse } from "next/server";
import { bearerOk } from "@/lib/bearer";
import { updateState } from "@/lib/store";

// Collega il bot al webhook della dashboard. Il token del bot resta solo nelle variabili d'ambiente di Vercel.
export async function POST(req: Request) {
  if (!bearerOk(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret) return NextResponse.json({ error: "TELEGRAM_BOT_TOKEN o TELEGRAM_WEBHOOK_SECRET mancanti su Vercel" }, { status: 400 });
  const base = new URL(req.url).origin;
  const api = (method: string, body?: object) =>
    fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) }).then((r) => r.json());
  const me = await api("getMe");
  const hook = await api("setWebhook", { url: `${base}/api/telegram`, secret_token: secret, allowed_updates: ["message", "edited_message", "channel_post"] });
  const info = await api("getWebhookInfo");
  if (me?.result?.username) await updateState((s) => { s.botUsername = me.result.username; });
  await api("setMyCommands", { commands: [{ command: "report", description: "Report di oggi" }, { command: "obiettivi", description: "Obiettivi della settimana" }, { command: "aiuto", description: "Come si usa" }] });
  return NextResponse.json({ bot: me?.result?.username ?? null, setWebhook: hook?.ok ?? false, description: hook?.description, webhook: { url: info?.result?.url, pending: info?.result?.pending_update_count, lastError: info?.result?.last_error_message ?? null } });
}
