import { i18n, requireAdmin } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { LOCALE } from "@/lib/i18n";
import { syncedLabel } from "@/lib/page-data";
import { BottomNav, Card, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

const TZ = process.env.APP_TIMEZONE || "Europe/Rome";

function NoData({ text }: { text: string }) {
  return <Card className="px-4 py-5 text-center text-sm text-mute">{text}</Card>;
}

export default async function AgendaPage() {
  await requireAdmin();
  const { lang, t } = await i18n();
  const s = await loadState();
  const loc = LOCALE[lang];
  const A = s.agenda ?? null;
  const fmtDay = new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
  const fmtTime = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  const fmtFull = new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });
  const now = Date.now();
  const events = (A?.events ?? []).filter((e) => new Date(e.end).getTime() >= now).sort((a, b) => a.start.localeCompare(b.start));
  const emails = [...(A?.emails ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const tg = [...(s.telegram ?? [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
  const synced = A ? syncedLabel(A.syncedAt, loc) : null;

  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6 lg:px-4">
        <h1 className="text-[28px] font-extrabold">{t.agenda}</h1>
        <p className="mt-0.5 text-[13px] text-mute">
          {A ? `Google · ${synced}` : "Dati Google non ancora ricevuti"}
          {A?.inbox?.unreadInbox != null && ` · ${A.inbox.unreadInbox} email non lette`}
        </p>
      </header>
      <main className="px-4 lg:grid lg:grid-cols-3 lg:gap-6">
        <div>
          <Label right={A ? String(events.length) : undefined}>Appuntamenti e Zoom</Label>
          <div className="flex flex-col gap-1.5">
            {!A && <NoData text="Dati non ricevuti: lo script Google non è ancora autorizzato." />}
            {A && !events.length && <NoData text="Nessun evento nei prossimi 7 giorni nel calendario." />}
            {events.map((e) => (
              <Card key={e.id} className="px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gold">
                  {fmtDay.format(new Date(e.start))}
                  {!e.allDay && ` · ${fmtTime.format(new Date(e.start))}–${fmtTime.format(new Date(e.end))}`}
                </p>
                <p className="mt-0.5 text-[15px] font-bold">{e.title || "(senza titolo)"}</p>
                {e.zoomUrl && (
                  <a href={e.zoomUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-[34px] items-center rounded-full bg-teal/15 px-3 text-xs font-bold text-teal">
                    Apri Zoom
                  </a>
                )}
              </Card>
            ))}
          </div>
        </div>
        <div>
          <Label right={A ? String(emails.length) : undefined}>Email con Zoom e inviti (7 giorni)</Label>
          <div className="flex flex-col gap-1.5">
            {!A && <NoData text="Dati non ricevuti." />}
            {A && !emails.length && <NoData text="Nessuna email con Zoom o inviti negli ultimi 7 giorni." />}
            {emails.map((m) => (
              <Card key={m.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={cx("truncate text-sm", m.unread ? "font-extrabold" : "font-semibold")}>{m.subject || "(senza oggetto)"}</p>
                  <span className="shrink-0 text-[11px] text-mute">{fmtFull.format(new Date(m.date))}</span>
                </div>
                <p className="truncate text-[11px] text-mute">{m.from}</p>
                <div className="mt-2 flex gap-2">
                  {m.zoomUrl && (
                    <a href={m.zoomUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[30px] items-center rounded-full bg-teal/15 px-3 text-xs font-bold text-teal">Zoom</a>
                  )}
                  <a href={m.link} target="_blank" rel="noreferrer" className="inline-flex min-h-[30px] items-center rounded-full border border-line px-3 text-xs font-bold">Gmail</a>
                </div>
              </Card>
            ))}
          </div>
        </div>
        <div>
          <Label right={tg.length ? String(tg.length) : undefined}>Telegram (bot)</Label>
          <div className="flex flex-col gap-1.5">
            {!tg.length && <NoData text="Nessun messaggio ricevuto dal bot." />}
            {tg.map((m) => (
              <Card key={m.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-bold">{m.from || m.chatTitle}</p>
                  <span className="shrink-0 text-[11px] text-mute">{fmtFull.format(new Date(m.date))}</span>
                </div>
                {m.chatType !== "private" && <p className="truncate text-[11px] text-mute">{m.chatTitle}</p>}
                <p className="mt-1 line-clamp-4 whitespace-pre-line text-[13px]">{m.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </main>
      <BottomNav role="superadmin" active="/leader/agenda" t={t} />
    </Screen>
  );
}
