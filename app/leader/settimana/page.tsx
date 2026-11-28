import Link from "next/link";
import { i18n, requireAdmin } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { addDays, today } from "@/lib/dates";
import { LOCALE } from "@/lib/i18n";
import { rankRows, weekRows, weekStart, type WeekRow } from "@/lib/week";
import { BottomNav, Card, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

const NO = "Report non ricevuto";

function goalText(r: WeekRow) {
  const g = r.goal;
  if (!g) return "Obiettivi non definiti";
  const parts = [
    g.contatti != null && `${g.contatti} contatti`,
    g.inviti != null && `${g.inviti} inviti`,
    g.incontri != null && `${g.incontri} incontri`,
    g.presentazioni != null && `${g.presentazioni} presentazioni`,
    g.partner != null && `${g.partner} partner`,
  ].filter(Boolean);
  return parts.join(" · ") + (g.formazione ? ` · Formazione: ${g.formazione}` : "");
}

const vs = (done: number, goal?: number) => (goal != null ? `${done}/${goal}` : String(done));

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  await requireAdmin();
  const { lang, t } = await i18n();
  const s = await loadState();
  const sp = await searchParams;
  const monday = weekStart(/^\d{4}-\d{2}-\d{2}$/.test(sp.w || "") ? sp.w! : today());
  const fmt = new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  const range = `${fmt.format(new Date(monday + "T12:00:00Z"))} – ${fmt.format(new Date(addDays(monday, 6) + "T12:00:00Z"))}`;
  const rows = weekRows(s, monday);
  const ranked = rankRows(rows);
  const missing = rows.filter((r) => r.days === 0);
  const tot = rows.reduce((a, r) => ({ c: a.c + r.contatti, i: a.i + r.incontri, p: a.p + r.presentazioni, n: a.n + r.partner }), { c: 0, i: 0, p: 0, n: 0 });

  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="flex flex-wrap items-end justify-between gap-3 px-5 pt-6 lg:px-4">
        <div>
          <h1 className="text-[28px] font-extrabold">{t.week}</h1>
          <p className="mt-0.5 text-[13px] text-mute">{range} · {rows.length} partecipanti con accesso · {rows.length - missing.length} report ricevuti</p>
        </div>
        <nav className="flex gap-1.5">
          <Link href={`/leader/settimana?w=${addDays(monday, -7)}`} className="min-h-[36px] rounded-full border border-line px-3.5 py-2 text-xs font-bold">← Precedente</Link>
          <Link href="/leader/settimana" className="min-h-[36px] rounded-full border border-line px-3.5 py-2 text-xs font-bold">Questa</Link>
          <Link href={`/leader/settimana?w=${addDays(monday, 7)}`} className="min-h-[36px] rounded-full border border-line px-3.5 py-2 text-xs font-bold">Successiva →</Link>
        </nav>
      </header>

      <main className="px-4">
        {!rows.length && (
          <Card className="mt-5 px-4 py-5 text-sm text-mute">
            Nessun partecipante ha ancora l&apos;accesso alla dashboard. I report arrivano quando inviti i membri da «{t.access}» e loro li inviano dall&apos;app o dal bot Telegram.
          </Card>
        )}

        {rows.length > 0 && (
          <>
            <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
              {[["Contatti", tot.c], ["Incontri", tot.i], ["Presentazioni", tot.p], ["Nuovi partner", tot.n]].map(([l, v]) => (
                <div key={l} className="rounded-2xl border border-line p-3">
                  <p className="text-xl font-extrabold">{v}</p>
                  <p className="text-[11px] text-mute">{l} · somma dei report ricevuti</p>
                </div>
              ))}
            </div>

            <div className="lg:grid lg:grid-cols-3 lg:gap-6">
              <div className="lg:col-span-2">
                <Label>Report della settimana</Label>
                <Card className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-mute">
                      <tr>{["Partecipante", "Obiettivi", "Giorni", "Contatti", "Incontri", "Presentaz.", "Partner"].map((h) => <th key={h} className="whitespace-nowrap px-3 py-3 font-bold">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.memberId} className="border-b border-line/60 last:border-0 align-top">
                          <td className="whitespace-nowrap px-3 py-2.5 font-bold"><Link href={`/leader/membro/${r.memberId}`} className="hover:text-gold">{r.name}</Link></td>
                          <td className={cx("px-3 py-2.5", !r.goal && "text-mute")}>{goalText(r)}</td>
                          {r.days === 0 ? (
                            <td colSpan={5} className="px-3 py-2.5 font-bold text-red">{NO}</td>
                          ) : (
                            <>
                              <td className="px-3 py-2.5">{r.days}/7</td>
                              <td className="px-3 py-2.5">{vs(r.contatti, r.goal?.contatti)}</td>
                              <td className="px-3 py-2.5">{vs(r.incontri, r.goal?.incontri)}</td>
                              <td className="px-3 py-2.5">{vs(r.presentazioni, r.goal?.presentazioni)}</td>
                              <td className="px-3 py-2.5">{vs(r.partner, r.goal?.partner)}</td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </div>
              <div>
                <Label>Classifica</Label>
                <Card className="divide-y divide-line">
                  {!ranked.length && <p className="px-4 py-5 text-center text-sm text-mute">Nessun report questa settimana.</p>}
                  {ranked.map((r, i) => (
                    <div key={r.memberId} className="flex items-center gap-3 px-4 py-2.5">
                      <span className={cx("w-6 text-center text-sm font-extrabold", i < 3 ? "text-gold" : "text-mute")}>{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.name}</span>
                      <span className="text-[11px] text-mute">{r.partner} partner · {r.presentazioni} pres. · {r.incontri} inc.</span>
                    </div>
                  ))}
                </Card>
                <p className="mt-2 px-1 text-[11px] text-mute">Ordine: nuovi partner, poi presentazioni, poi incontri, poi contatti. Solo chi ha inviato almeno un report.</p>
                {missing.length > 0 && (
                  <>
                    <Label right={String(missing.length)}>{NO}</Label>
                    <Card className="px-4 py-3 text-sm">{missing.map((r) => r.name).join(", ")}</Card>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </main>
      <BottomNav role="superadmin" active="/leader/settimana" t={t} />
    </Screen>
  );
}
