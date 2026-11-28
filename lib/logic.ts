import { addDays } from "./dates";
import { Q, type T } from "./i18n";
import { REPORT_FIELDS, type DailyReport, type Lang, type Member, type Question, type State, type TeamMemberMwr } from "./types";

export const dayScore = (r?: DailyReport | null) => {
  if (!r) return 0;
  const parts = REPORT_FIELDS.filter((f) => f.target > 0).map((f) => Math.min(1, r[f.key] / f.target));
  return Math.round(Math.min(1, parts.reduce((a, b) => a + b, 0) / parts.length + (r.iscrizioni > 0 ? 0.15 : 0)) * 100);
};

const days = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);

export const mwrOf = (s: State, m: Member | undefined | null): TeamMemberMwr | null =>
  m?.mwrUsername ? s.team.find((x) => x.username.toLowerCase() === m.mwrUsername!.toLowerCase()) ?? null : null;

export const fullName = (m: TeamMemberMwr) => `${m.firstName} ${m.lastName}`.trim();

export type Severity = "high" | "mid" | "info";
export interface Alert {
  id: string;
  sev: Severity;
  title: string;
  sub?: string;
  who?: string[];
  bar?: { left: number; right: number };
  value?: string;
  href?: string;
}

export function buildAlerts(s: State, date: string, t: T): Alert[] {
  const out: Alert[] = [];
  const short = (m: TeamMemberMwr) => `${m.firstName} ${m.lastName.charAt(0)}.`;

  const notQ = s.team.filter((m) => !m.qualified);
  if (notQ.length) out.push({ id: "notq", sev: "high", title: t.aNotQ(notQ.length), who: notQ.map(short), href: "/leader/team?f=1" });

  const renew = s.team.filter((m) => m.nextBillingDate && days(date, m.nextBillingDate) >= 0 && days(date, m.nextBillingDate) <= 7);
  if (renew.length) out.push({ id: "renew", sev: "high", title: t.aRenew(renew.length), who: renew.map((m) => `${short(m)} ${m.nextBillingDate!.slice(5)}`), href: "/leader/team" });

  const L = s.leader;
  if (L?.leftPoints != null && L?.rightPoints != null && Math.min(L.leftPoints, L.rightPoints) < 0.5 * Math.max(L.leftPoints, L.rightPoints)) {
    out.push({ id: "dual", sev: "mid", title: t.aWeak(L.leftPoints < L.rightPoints ? t.left : t.right), bar: { left: L.leftPoints, right: L.rightPoints } });
  }
  const g = L?.boost?.gold;
  if (g && g[0] < g[1]) out.push({ id: "boost", sev: "mid", title: `Boost Gold ${g[0]} / ${g[1]}`, sub: t.aBoost });

  const members = s.members.filter((m) => m.role === "member" && m.active && m.pinHash);
  if (members.length) {
    const done = new Set(s.reports.filter((r) => r.date === date).map((r) => r.memberId));
    const n = members.filter((m) => done.has(m.id)).length;
    if (n < members.length) out.push({ id: "reports", sev: "info", title: t.aReports, value: `${n}/${members.length}`, who: members.filter((m) => !done.has(m.id)).map((m) => m.name) });
    const todayQs = s.questions.filter((q) => q.date === date);
    const pending = members.filter((m) => todayQs.some((q) => (q.memberId === m.id || q.memberId === null) && !s.answers.some((a) => a.questionId === q.id && a.memberId === m.id)));
    if (pending.length) out.push({ id: "answers", sev: "info", title: t.aUnanswered, value: String(pending.length), who: pending.map((m) => m.name), href: "/leader/domande" });
  }

  const fresh = s.team.filter((m) => m.joinDate && days(m.joinDate, date) <= 14);
  if (fresh.length) out.push({ id: "new", sev: "info", title: t.aNew(fresh.length), who: fresh.map(short) });

  const ord = { high: 0, mid: 1, info: 2 };
  return out.sort((a, b) => ord[a.sev] - ord[b.sev]);
}

export function priorities(mwr: TeamMemberMwr | null, reportedYesterday: boolean, date: string, t: T): string[] {
  const p: string[] = [];
  if (mwr && !mwr.qualified) p.push(t.pPay);
  if (mwr?.nextBillingDate) {
    const d = days(date, mwr.nextBillingDate);
    if (d >= 0 && d <= 7) p.push(t.pRenew(d));
  }
  if (mwr && mwr.qla === 0) p.push(t.pFirst);
  if (mwr && !mwr.turbo) p.push(t.pTurbo);
  if (!reportedYesterday) p.push(t.pReport);
  if (!p.length) p.push(t.pGood);
  return p.slice(0, 4);
}

export function autoQuestions(s: State, m: Member, date: string): Question[] {
  const mine = s.reports.filter((r) => r.memberId === m.id);
  const y = mine.find((r) => r.date === addDays(date, -1));
  const last3 = [1, 2, 3].map((i) => mine.find((r) => r.date === addDays(date, -i)));
  const mwr = mwrOf(s, m);
  const picks: (keyof typeof Q)[] = [];
  if (mwr && !mwr.qualified) picks.push("notQualified");
  if (mwr?.nextBillingDate && days(date, mwr.nextBillingDate) >= 0 && days(date, mwr.nextBillingDate) <= 7) picks.push("renewal");
  if (!y) picks.push("noReport");
  else {
    if (y.contatti === 0) picks.push("zeroContacts");
    if (y.contatti > 0 && y.followup < Math.ceil(y.contatti / 2)) picks.push("followup");
  }
  if (last3.every((r) => !r || r.presentazioni === 0)) picks.push("demos");
  if (mwr && mwr.qla === 0) picks.push("firstCustomer");
  if (!picks.length) picks.push("reflect");
  return picks.slice(0, 2).map((k) => ({ id: `${date}-${m.id}-${k}`, date, memberId: m.id, text: Q[k].it, i18n: Q[k], source: "auto" as const, reason: k }));
}

export const qText = (q: Question, lang: Lang) => q.i18n?.[lang] || q.text;

export function ensureQuestions(s: State, date: string): boolean {
  let added = false;
  for (const m of s.members.filter((x) => x.role === "member" && x.active)) {
    if (s.questions.some((q) => q.date === date && q.memberId === m.id && q.source === "auto")) continue;
    s.questions.push(...autoQuestions(s, m, date));
    added = true;
  }
  return added;
}
