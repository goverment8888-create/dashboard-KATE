import { addDays } from "./dates";
import type { DailyReport, State, WeeklyGoal } from "./types";

// Lunedì della settimana che contiene la data ISO (YYYY-MM-DD).
export function weekStart(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -dow);
}

export const weekDays = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

export interface WeekRow {
  memberId: string;
  name: string;
  goal: WeeklyGoal | null;
  days: number;
  contatti: number;
  followup: number;
  incontri: number;
  presentazioni: number;
  guestPass: number;
  partner: number;
  notes: string[];
}

export function weekRows(s: State, monday: string): WeekRow[] {
  const days = new Set(weekDays(monday));
  return s.members
    .filter((m) => m.active && m.role === "member")
    .map((m) => {
      const reps: DailyReport[] = s.reports.filter((r) => r.memberId === m.id && days.has(r.date));
      const sum = (k: "contatti" | "followup" | "presentazioni" | "guestPass" | "iscrizioni" | "incontri") => reps.reduce((a, r) => a + (Number(r[k]) || 0), 0);
      return {
        memberId: m.id,
        name: m.name,
        goal: (s.goals ?? []).find((g) => g.memberId === m.id && g.week === monday) ?? null,
        days: reps.length,
        contatti: sum("contatti"),
        followup: sum("followup"),
        incontri: sum("incontri"),
        presentazioni: sum("presentazioni"),
        guestPass: sum("guestPass"),
        partner: sum("iscrizioni"),
        notes: reps.map((r) => r.note).filter((x): x is string => !!x),
      };
    });
}

// Classifica trasparente: prima i nuovi partner, poi le presentazioni, poi gli incontri, poi i contatti.
export const rankRows = (rows: WeekRow[]) =>
  rows.filter((r) => r.days > 0).sort((a, b) => b.partner - a.partner || b.presentazioni - a.presentazioni || b.incontri - a.incontri || b.contatti - a.contatti);
