import "server-only";
import { createHmac } from "node:crypto";

// Codice personale per collegare un membro al bot: /start CODICE. Calcolato, non salvato.
export const tgCode = (memberId: string) =>
  createHmac("sha256", process.env.AUTH_SECRET || "dev-secret").update("tg:" + memberId).digest("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();

const KEYS: Record<string, "contatti" | "followup" | "incontri" | "presentazioni" | "guestPass" | "iscrizioni" | "inviti"> = {
  contatti: "contatti", contatto: "contatti", contacts: "contatti", "контакты": "contatti", "контактов": "contatti",
  followup: "followup", "follow-up": "followup", "повторные": "followup",
  incontri: "incontri", incontro: "incontri", meetings: "incontri", "встречи": "incontri", "встреч": "incontri",
  presentazioni: "presentazioni", presentazione: "presentazioni", zoom: "presentazioni", presentations: "presentazioni", "презентации": "presentazioni", "презентаций": "presentazioni",
  guestpass: "guestPass", "guest": "guestPass", pass: "guestPass",
  partner: "iscrizioni", iscrizioni: "iscrizioni", iscritti: "iscrizioni", partners: "iscrizioni", "партнеры": "iscrizioni", "партнёры": "iscrizioni", "партнеров": "iscrizioni",
  inviti: "inviti", invito: "inviti", invites: "inviti", "приглашения": "inviti", "приглашений": "inviti",
};

// "contatti 5 incontri 2 presentazioni 1" oppure "contatti: 5, incontri: 2" → { contatti: 5, ... }
export function parseCounts(text: string) {
  const out: Partial<Record<(typeof KEYS)[string], number>> = {};
  const re = /([\p{L}-]+)\s*[:=]?\s*(\d{1,3})/gu;
  for (const m of text.toLowerCase().matchAll(re)) {
    const k = KEYS[m[1]];
    if (k) out[k] = Number(m[2]);
  }
  return out;
}

export async function tgSend(chatId: number, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) }).catch(() => {});
}
