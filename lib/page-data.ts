import "server-only";
import { loadState, updateState } from "./store";
import { ensureQuestions } from "./logic";
import { today } from "./dates";
import type { State } from "./types";

export async function stateForToday(): Promise<{ s: State; date: string }> {
  const date = today();
  const s = await loadState();
  const probe = structuredClone(s);
  if (ensureQuestions(probe, date)) {
    const fresh = await updateState((st) => {
      ensureQuestions(st, date);
      return st;
    });
    return { s: fresh, date };
  }
  return { s, date };
}

export function syncedLabel(iso: string | null, locale: string) {
  if (!iso) return null;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: process.env.APP_TIMEZONE || "Europe/Rome" }).format(new Date(iso));
}
