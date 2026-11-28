import { redirect } from "next/navigation";
import { i18n, requireSession } from "@/lib/auth";
import { addDays } from "@/lib/dates";
import { mwrOf, priorities, qText } from "@/lib/logic";
import { stateForToday } from "@/lib/page-data";
import { LOCALE } from "@/lib/i18n";
import { AnswerForm, DailyForm, UploadButton } from "@/components/client";
import { BottomNav, Card, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const me = await requireSession();
  if (me.role === "superadmin") redirect("/leader");
  const { lang, t } = await i18n();
  const { s, date } = await stateForToday();
  const m = s.members.find((x) => x.id === me.memberId)!;
  const mwr = mwrOf(s, m);
  const report = s.reports.find((r) => r.memberId === m.id && r.date === date);
  const yesterday = s.reports.some((r) => r.memberId === m.id && r.date === addDays(date, -1));
  const prio = priorities(mwr, yesterday, date, t);
  const qs = s.questions.filter((q) => q.date === date && (q.memberId === m.id || q.memberId === null));
  const ans = (qid: string) => s.answers.find((a) => a.questionId === qid && a.memberId === m.id)?.text ?? "";
  const [first, ...rest] = qs;
  const dateLabel = new Intl.DateTimeFormat(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" }).format(new Date(date + "T12:00:00Z"));
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6">
        <p className="text-[13px] capitalize text-mute">{dateLabel}</p>
        <h1 className="mt-1 text-[28px] font-extrabold">{t.hello}, {m.name.split(" ")[0]}</h1>
        {mwr && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className={cx("rounded-full px-3 py-1 text-xs font-bold", mwr.qualified ? "bg-teal/15 text-teal" : "bg-red/15 text-red")}>{mwr.qualified ? `✓ ${t.ok}` : t.notQualified}</span>
            <span className="rounded-full bg-ink-3 px-3 py-1 text-xs font-bold">{mwr.rank}</span>
            {mwr.turbo && <span className="rounded-full bg-ink-3 px-3 py-1 text-xs font-bold text-gold">Turbo</span>}
            <span className="rounded-full bg-ink-3 px-3 py-1 text-xs font-bold">{mwr.teamPoints} {t.pts}</span>
          </div>
        )}
      </header>
      <main className="px-4">
        <Label>{t.priorities}</Label>
        <Card className="divide-y divide-line">
          {prio.map((p) => (<p key={p} className="flex items-center gap-3 px-4 py-3 text-[15px] font-semibold"><span className="h-2.5 w-2.5 shrink-0 rounded-full bg-gold" />{p}</p>))}
        </Card>
        <Label right={report ? t.reportDone : t.reportTodo}>{t.today}</Label>
        <DailyForm
          initial={{ contatti: report?.contatti ?? 0, followup: report?.followup ?? 0, presentazioni: report?.presentazioni ?? 0 }}
          question={first ? { id: first.id, text: qText(first, lang), answer: ans(first.id) } : null}
          labels={{ fields: [{ key: "contatti", label: t.cContacts }, { key: "followup", label: t.cFollow }, { key: "presentazioni", label: t.cDemo }], send: t.send, q: t.questionOfDay, ph: t.answer }}
        />
        {rest.map((q) => (<div key={q.id} className="mt-2.5"><AnswerForm q={{ id: q.id, text: qText(q, lang) }} answer={ans(q.id)} labels={{ ph: t.answer, send: t.send }} /></div>))}
        <div className="mt-2.5"><UploadButton label={t.upload} /></div>
      </main>
      <BottomNav role="member" active="/oggi" t={t} />
    </Screen>
  );
}
