import Link from "next/link";
import { i18n, requireAdmin } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { addDays, today } from "@/lib/dates";
import { LOCALE } from "@/lib/i18n";
import { fullName } from "@/lib/logic";
import { rankRows, weekRows, weekStart, type WeekRow } from "@/lib/week";
import { CopyButton } from "@/components/client";
import { toggleRemindersAction } from "@/lib/actions";
import { BottomNav, Card, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

const NO = "Report non ricevuto";

// Confronto obiettivi/risultati: solo dove l'obiettivo esiste davvero.
function gaps(r: WeekRow) {
  const g = r.goal;
  if (!g || r.days === 0) return [];
  const out: string[] = [];
  const chk = (label: string, done: number, goal?: number) => {
    if (goal != null && goal > 0 && done < goal) out.push(`${label} ${done}/${goal}`);
  };
  chk("contatti", r.contatti, g.contatti);
  chk("incontri", r.incontri, g.incontri);
  chk("presentazioni", r.presentazioni, g.presentazioni);
  chk("partner", r.partner, g.partner);
  return out;
}

function Msg({ title, it, ru }: { title: string; it: string; ru: string }) {
  return (
    <Card className="px-4 py-3">
      <p className="text-sm font-bold">{title}</p>
      <p className="mt-1.5 whitespace-pre-line text-[13px] text-mute">{it}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <CopyButton text={it} label="Copia IT" />
        <CopyButton text={ru} label="Copia RU" />
      </div>
    </Card>
  );
}

export default async function MeetingPage() {
  await requireAdmin();
  const { lang, t } = await i18n();
  const s = await loadState();
  const thisMonday = weekStart(today());
  const lastMonday = addDays(thisMonday, -7);
  const fmt = new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  const d = (iso: string) => fmt.format(new Date(iso + "T12:00:00Z"));

  const last = weekRows(s, lastMonday);
  const now = weekRows(s, thisMonday);
  const ranked = rankRows(last);
  const top = ranked.slice(0, 3);
  const noReport = last.filter((r) => r.days === 0);
  const withGaps = last.map((r) => ({ r, g: gaps(r) })).filter((x) => x.g.length);
  const noGoalsNow = now.filter((r) => !r.goal);
  const tot = last.reduce((a, r) => ({ c: a.c + r.contatti, i: a.i + r.incontri, p: a.p + r.presentazioni, n: a.n + r.partner }), { c: 0, i: 0, p: 0, n: 0 });
  const notQualified = s.team.filter((m) => !m.qualified).map(fullName);
  const names = (rows: WeekRow[]) => rows.map((r) => r.name).join(", ");

  const script = [
    `ZOOM SETTIMANALE PHOENIX · ${d(thisMonday)} (45-60 minuti)`,
    "",
    "1. Benvenuto e motivazione (5 min)",
    "2. Risultati della settimana " + `${d(lastMonday)} – ${d(addDays(lastMonday, 6))}:`,
    last.length ? `   Report ricevuti ${last.length - noReport.length}/${last.length}. Totale: ${tot.c} contatti, ${tot.i} incontri, ${tot.p} presentazioni, ${tot.n} nuovi partner.` : "   Nessun partecipante con accesso: dati non disponibili.",
    "3. Report dei partecipanti (15 min): ognuno 1-2 minuti, numeri e un fatto concreto.",
    top.length ? `   Migliori risultati: ${top.map((r) => `${r.name} (${r.partner} partner, ${r.presentazioni} presentazioni)`).join("; ")}.` : "   Migliori risultati: nessun report ricevuto.",
    noReport.length ? `   ${NO}: ${names(noReport)}.` : "",
    "4. Analisi (10 min): cosa ha funzionato, dove si è persa continuità.",
    withGaps.length ? `   Obiettivi non raggiunti: ${withGaps.map((x) => `${x.r.name} (${x.g.join(", ")})`).join("; ")}.` : "   Obiettivi non raggiunti: nessun confronto possibile (obiettivi o report mancanti).",
    "5. Difficoltà e casi di successo (10 min): una difficoltà e un successo a testa.",
    "6. Obiettivi della nuova settimana (10 min): numeri concreti per contatti, inviti, incontri, presentazioni, partner.",
    "   Ognuno li invia al bot con /obiettivi subito dopo lo Zoom.",
    notQualified.length ? `   Biz Center: ${notQualified.length} non qualificati (${notQualified.join(", ")}).` : "",
    "7. Motivazione e chiusura (5 min): un impegno a testa per domani.",
  ].filter((x) => x !== "").join("\n");

  const remindIt = noReport.length
    ? `Ciao ${names(noReport)}! 🌟 Non ho ancora ricevuto il vostro report della settimana. Bastano 30 secondi: scrivete al bot @${s.botUsername ?? "KateTeam8888bot"}\n/report contatti … incontri … presentazioni … partner …\nGrazie, contiamo su di voi! 🔥`
    : last.length ? "Tutti hanno inviato il report della settimana scorsa. Grazie a tutti! 🔥" : "Nessun partecipante ha ancora l'accesso alla dashboard: niente da ricordare.";
  const remindRu = noReport.length
    ? `Привет, ${names(noReport)}! 🌟 Мы ещё не получили ваш отчёт за неделю. Это 30 секунд: напишите боту @${s.botUsername ?? "KateTeam8888bot"}\n/report contatti … incontri … presentazioni … partner …\nСпасибо, рассчитываем на вас! 🔥`
    : last.length ? "Все прислали отчёт за прошлую неделю. Спасибо всем! 🔥" : "—";
  const goalsIt = `Buon lunedì, Phoenix! ☀️ Nuova settimana, nuovi obiettivi. Inviate i vostri numeri al bot @${s.botUsername ?? "KateTeam8888bot"}:\n/obiettivi contatti … inviti … incontri … presentazioni … partner …\nObiettivi concreti e realistici: ogni settimana un passo vero. 🔥`;
  const goalsRu = `Доброго понедельника, Phoenix! ☀️ Новая неделя, новые цели. Отправьте свои цифры боту @${s.botUsername ?? "KateTeam8888bot"}:\n/obiettivi contatti … inviti … incontri … presentazioni … partner …\nКонкретные и реальные цели: каждую неделю настоящий шаг. 🔥`;
  const thanksIt = top.length ? `Complimenti a ${top.map((r) => r.name).join(", ")} per i risultati della settimana! 👏 Avete dimostrato che con azioni concrete i risultati arrivano. Avanti così, Phoenix! 🔥` : "";
  const thanksRu = top.length ? `Поздравляем ${top.map((r) => r.name).join(", ")} с результатами недели! 👏 Вы показали, что конкретные действия дают результат. Так держать, Phoenix! 🔥` : "";

  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6 lg:px-4">
        <h1 className="text-[28px] font-extrabold">Riunione</h1>
        <p className="mt-0.5 text-[13px] text-mute">Zoom settimanale · settimana scorsa {d(lastMonday)} – {d(addDays(lastMonday, 6))}</p>
      </header>
      <main className="px-4 lg:grid lg:grid-cols-2 lg:gap-6">
        <div>
          <Label>Scaletta dello Zoom (con i dati veri)</Label>
          <Card className="px-4 py-3">
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{script}</pre>
            <div className="mt-3 flex gap-2">
              <CopyButton text={script} label="Copia scaletta (anche per un altro conduttore)" />
            </div>
          </Card>

          <Label>Report della settimana scorsa</Label>
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-mute">
                <tr>{["Partecipante", "Risultati", "Contatti", "Incontri", "Presentaz.", "Partner"].map((h) => <th key={h} className="whitespace-nowrap px-3 py-3 font-bold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {!last.length && <tr><td colSpan={6} className="px-3 py-4 text-mute">Nessun partecipante con accesso alla dashboard.</td></tr>}
                {last.map((r) => (
                  <tr key={r.memberId} className="border-b border-line/60 last:border-0">
                    <td className="whitespace-nowrap px-3 py-2.5 font-bold">{r.name}</td>
                    {r.days === 0 ? (
                      <td colSpan={5} className="px-3 py-2.5 font-bold text-red">{NO}</td>
                    ) : (
                      <>
                        <td className="px-3 py-2.5 text-mute">{r.days}/7 giorni{r.notes.length ? ` · ${r.notes[r.notes.length - 1]}` : ""}</td>
                        <td className="px-3 py-2.5">{r.contatti}</td>
                        <td className="px-3 py-2.5">{r.incontri}</td>
                        <td className="px-3 py-2.5">{r.presentazioni}</td>
                        <td className="px-3 py-2.5">{r.partner}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div>
          <Label>Analisi (solo fatti)</Label>
          <Card className="divide-y divide-line text-sm">
            <div className="px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-[0.08em] text-teal">Migliori risultati</p><p className="mt-1">{top.length ? top.map((r) => `${r.name}: ${r.partner} partner, ${r.presentazioni} presentazioni, ${r.incontri} incontri`).join(" · ") : "Nessun report ricevuto."}</p></div>
            <div className="px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber">Obiettivi non raggiunti</p><p className="mt-1">{withGaps.length ? withGaps.map((x) => `${x.r.name}: ${x.g.join(", ")}`).join(" · ") : "Nessun confronto possibile: servono obiettivi e report."}</p></div>
            <div className="px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-[0.08em] text-red">Serve supporto ({NO})</p><p className="mt-1">{!last.length ? "Nessun partecipante con accesso alla dashboard." : noReport.length ? names(noReport) : "Nessuno."}</p></div>
            <div className="px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-[0.08em] text-mute">Biz Center · non qualificati</p><p className="mt-1">{notQualified.length ? notQualified.join(", ") : "Nessuno."}</p></div>
          </Card>

          <Label right={`da lunedì ${d(thisMonday)}`}>Piano della settimana</Label>
          <Card className="divide-y divide-line text-sm">
            {!now.length && <p className="px-4 py-4 text-mute">Nessun partecipante con accesso alla dashboard.</p>}
            {now.map((r) => (
              <div key={r.memberId} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <span className="font-bold">{r.name}</span>
                <span className={cx("text-right text-[12px]", r.goal ? "" : "text-mute")}>
                  {r.goal ? [r.goal.contatti != null && `${r.goal.contatti} contatti`, r.goal.inviti != null && `${r.goal.inviti} inviti`, r.goal.incontri != null && `${r.goal.incontri} incontri`, r.goal.presentazioni != null && `${r.goal.presentazioni} pres.`, r.goal.partner != null && `${r.goal.partner} partner`].filter(Boolean).join(" · ") : "Obiettivi non definiti"}
                </span>
              </div>
            ))}
          </Card>
          {noGoalsNow.length > 0 && <p className="mt-2 px-1 text-[11px] text-mute">Senza obiettivi questa settimana: {names(noGoalsNow)}.</p>}

          <Label>Messaggi pronti (Telegram / WhatsApp)</Label>
          <div className="flex flex-col gap-2">
            <Msg title="Promemoria report" it={remindIt} ru={remindRu} />
            <Msg title="Lunedì: obiettivi della settimana" it={goalsIt} ru={goalsRu} />
            {thanksIt && <Msg title="Complimenti ai migliori" it={thanksIt} ru={thanksRu} />}
          </div>
          <Label>Promemoria automatici del bot</Label>
          <Card className="px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <p>
                {s.remindersEnabled ? <span className="font-bold text-teal">Attivi</span> : <span className="font-bold text-mute">Spenti</span>} · ogni sera alle 18:00 UTC a chi non ha fatto il report, il lunedì alle 07:00 UTC a chi non ha gli obiettivi. Solo ai membri collegati al bot ({s.members.filter((m) => m.role === "member" && m.telegramId).length}).
              </p>
              <form action={toggleRemindersAction}>
                <button className={cx("min-h-[36px] shrink-0 rounded-full px-4 text-xs font-bold", s.remindersEnabled ? "border border-line" : "bg-gold text-ink")}>{s.remindersEnabled ? "Spegni" : "Attiva"}</button>
              </form>
            </div>
            {(s.remindersLog ?? []).length > 0 && <p className="mt-2 text-[11px] text-mute">Ultimo invio: {s.remindersLog!.at(-1)!.kind} · {s.remindersLog!.at(-1)!.sent} messaggi · {new Date(s.remindersLog!.at(-1)!.at).toISOString().slice(0, 16).replace("T", " ")} UTC</p>}
          </Card>
          <p className="mt-2 px-1 text-[11px] text-mute">
            I messaggi qui sopra non partono da soli: li copi tu e li incolli dove vuoi. Dettaglio per persona in <Link href="/leader/settimana" className="underline">Settimana</Link>.
          </p>
        </div>
      </main>
      <BottomNav role="superadmin" active="/leader/riunione" t={t} />
    </Screen>
  );
}
