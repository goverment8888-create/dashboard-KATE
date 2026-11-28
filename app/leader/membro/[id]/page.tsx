import { notFound } from "next/navigation";
import { i18n, requireAdmin } from "@/lib/auth";
import { lastDays } from "@/lib/dates";
import { dayScore, mwrOf, qText } from "@/lib/logic";
import { loadState } from "@/lib/store";
import { BottomNav, Card, Initials, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { lang, t } = await i18n();
  const s = await loadState();
  const m = s.members.find((x) => x.id === id);
  if (!m) notFound();
  const mwr = mwrOf(s, m);
  const days = lastDays(14);
  const reps = s.reports.filter((r) => r.memberId === id);
  const qs = s.questions.filter((q) => (q.memberId === id || q.memberId === null) && q.date >= days[7]).sort((a, b) => b.date.localeCompare(a.date));
  const files = s.files.filter((f) => f.memberId === id).slice(-20).reverse();
  const color = (sc: number, has: boolean) => (!has ? "var(--color-track)" : sc >= 70 ? "var(--color-teal)" : sc >= 35 ? "var(--color-amber)" : "var(--color-red)");
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="flex items-center gap-3 px-5 pt-6">
        <Initials name={m.name} size={48} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold">{m.name}</h1>
          {mwr && <p className={cx("text-xs font-bold", mwr.qualified ? "text-teal" : "text-red")}>{mwr.qualified ? t.ok : t.notQualified} · {mwr.rank} · {mwr.teamPoints} {t.pts}</p>}
        </div>
      </header>
      <main className="px-4">
        <Label>14</Label>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const r = reps.find((x) => x.date === d);
            const sc = dayScore(r);
            return (<span key={d} className="grid aspect-square place-items-center rounded-lg text-[11px] font-bold text-ink" style={{ background: color(sc, !!r) }} title={d}>{r ? sc : ""}</span>);
          })}
        </div>
        <Label>{t.questions}</Label>
        <Card className="divide-y divide-line">
          {qs.map((q) => {
            const a = s.answers.find((x) => x.questionId === q.id && x.memberId === id);
            return (
              <div key={q.id} className="px-4 py-3">
                <p className="text-[11px] text-mute">{q.date.slice(5)}</p>
                <p className="text-sm font-semibold">{qText(q, lang)}</p>
                <p className={cx("mt-1 text-sm", a ? "text-cream" : "italic text-mute-2")}>{a ? a.text : t.waiting}</p>
              </div>
            );
          })}
          {!qs.length && <p className="px-4 py-4 text-sm text-mute">{t.noQuestions}</p>}
        </Card>
        <Label>{t.files}</Label>
        <Card className="divide-y divide-line">
          {files.map((f) => (<a key={f.id} href={`/api/files/${f.id}`} target="_blank" rel="noreferrer" className="block truncate px-4 py-3 text-sm font-semibold">{f.name}</a>))}
          {!files.length && <p className="px-4 py-4 text-sm text-mute">{t.noFiles}</p>}
        </Card>
      </main>
      <BottomNav role="superadmin" active="/leader/team" t={t} />
    </Screen>
  );
}
