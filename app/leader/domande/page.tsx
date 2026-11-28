import { i18n, requireAdmin } from "@/lib/auth";
import { deleteQuestionAction } from "@/lib/actions";
import { qText } from "@/lib/logic";
import { stateForToday } from "@/lib/page-data";
import { QuestionForm } from "@/components/client";
import { BottomNav, Card, Initials, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function QuestionsPage() {
  await requireAdmin();
  const { lang, t } = await i18n();
  const { s, date } = await stateForToday();
  const members = s.members.filter((m) => m.role === "member" && m.active);
  const qs = s.questions.filter((q) => q.date === date);
  const ans = (qid: string, mid: string) => s.answers.find((a) => a.questionId === qid && a.memberId === mid);
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6">
        <h1 className="text-[28px] font-extrabold">{t.questions}</h1>
      </header>
      <main className="px-4">
        <Label>{t.addQuestion}</Label>
        <QuestionForm members={members.map((m) => ({ id: m.id, name: m.name }))} labels={{ ph: t.addQuestion, all: t.forAll, add: t.add }} />
        {members.map((m) => {
          const mine = qs.filter((q) => q.memberId === m.id || q.memberId === null);
          const done = mine.filter((q) => ans(q.id, m.id)).length;
          return (
            <Card key={m.id} className="mt-2.5">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <Initials name={m.name} size={32} />
                <p className="flex-1 truncate font-bold">{m.name}</p>
                <span className={cx("text-xs font-extrabold", done === mine.length && mine.length ? "text-teal" : "text-amber")}>{done}/{mine.length} {t.answers}</span>
              </div>
              <ul>
                {mine.map((q) => {
                  const a = ans(q.id, m.id);
                  return (
                    <li key={q.id} className="border-b border-line/60 px-4 py-3 last:border-0">
                      <div className="flex gap-2">
                        <p className="flex-1 text-sm font-semibold">{qText(q, lang)}</p>
                        {q.source === "leader" && (
                          <form action={deleteQuestionAction}>
                            <input type="hidden" name="id" value={q.id} />
                            <button aria-label="✕" className="h-8 w-8 rounded-full text-mute">✕</button>
                          </form>
                        )}
                      </div>
                      <p className={cx("mt-1.5 text-sm", a ? "rounded-xl bg-ink px-3 py-2" : "italic text-mute-2")}>{a ? a.text : t.waiting}</p>
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </main>
      <BottomNav role="superadmin" active="/leader/domande" t={t} />
    </Screen>
  );
}
