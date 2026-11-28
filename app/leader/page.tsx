import Link from "next/link";
import { i18n, requireAdmin } from "@/lib/auth";
import { buildAlerts, type Alert } from "@/lib/logic";
import { stateForToday, syncedLabel } from "@/lib/page-data";
import { LOCALE } from "@/lib/i18n";
import { BottomNav, Card, Icon, Label, Ring, Screen, Svg, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

const tone = {
  high: { bg: "bg-red/15", fg: "#e5786b", icon: Icon.alert },
  mid: { bg: "bg-amber/15", fg: "#e8b04b", icon: Icon.up },
  info: { bg: "bg-teal/15", fg: "#6cc5c0", icon: Icon.list },
};

function AlertRow({ a }: { a: Alert }) {
  const c = tone[a.sev];
  const body = (
    <Card className="flex items-start gap-3 px-4 py-3.5">
      <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", c.bg)}>
        <Svg d={a.id === "boost" ? Icon.bolt : c.icon} size={18} color={c.fg} width={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[15px] font-bold">{a.title}</p>
          {a.value && <span className="text-[15px] font-extrabold" style={{ color: c.fg }}>{a.value}</span>}
        </div>
        {a.sub && <p className="mt-0.5 text-xs text-mute">{a.sub}</p>}
        {a.bar && (
          <div className="mt-2">
            <div className="flex h-1.5 overflow-hidden rounded-full bg-ink-3">
              <div className="bg-amber" style={{ width: `${(a.bar.left / Math.max(1, a.bar.left + a.bar.right)) * 100}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-mute">
              <span>{a.bar.left}</span>
              <span>{a.bar.right}</span>
            </div>
          </div>
        )}
        {a.who && a.who.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {a.who.slice(0, 5).map((w) => (<span key={w} className="rounded-full bg-ink-3 px-2.5 py-1 text-xs font-semibold">{w}</span>))}
            {a.who.length > 5 && <span className="px-1 py-1 text-xs text-mute">+{a.who.length - 5}</span>}
          </div>
        )}
      </div>
      {a.href && (
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: c.fg }}>
          <Svg d={Icon.arrow} size={16} color="#0e1a24" width={2.6} />
        </span>
      )}
    </Card>
  );
  return a.href ? <Link href={a.href}>{body}</Link> : body;
}

export default async function LeaderToday() {
  const me = await requireAdmin();
  const { lang, t } = await i18n();
  const { s, date } = await stateForToday();
  const L = s.leader;
  const alerts = buildAlerts(s, date, t);
  const dateLabel = new Intl.DateTimeFormat(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" }).format(new Date(date + "T12:00:00Z"));
  const synced = syncedLabel(s.teamSyncedAt, LOCALE[lang]);
  const evFmt = new Intl.DateTimeFormat(LOCALE[lang], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: process.env.APP_TIMEZONE || "Europe/Rome" });
  const upcoming = (s.agenda?.events ?? []).filter((e) => new Date(e.end).getTime() >= Date.now()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 3);
  const kpis = [
    { label: t.kQp, value: L?.qualificationPts ?? "—" },
    { label: t.kTeam, value: L?.teamSponsorPoints ?? "—" },
    { label: t.kResid, value: L?.residualBalance != null ? `$${L.residualBalance}` : "—", gold: true },
  ];
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="flex items-center gap-4 px-5 pt-6 lg:px-4">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] capitalize text-mute">{dateLabel}</p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight">{t.hello}, {me.name}</h1>
        </div>
        {L?.pctToNextRank != null ? <Ring pct={L.pctToNextRank} top={`${L.pctToNextRank}%`} bottom={L.nextRank ?? ""} /> : L?.rank ? <Ring pct={100} top={L.rank} /> : null}
      </header>

      <main className="px-4 lg:grid lg:grid-cols-3 lg:gap-6">
        <div className="lg:col-span-2">
        <Label right={synced ? `${t.syncedAt} · ${synced}` : t.notSynced}>{t.today}</Label>
        <div className="flex flex-col gap-2">
          {alerts.length ? alerts.map((a) => <AlertRow key={a.id} a={a} />) : <Card className="px-4 py-5 text-center text-sm text-mute">{s.team.length ? "✓" : t.noTeam}</Card>}
        </div>
        </div>

        <div className="mt-4 flex gap-2 lg:hidden">
          <Link href="/leader/riunione" className="flex-1 rounded-2xl border border-line p-3 text-center text-sm font-bold">Riunione</Link>
          <Link href="/leader/domande" className="flex-1 rounded-2xl border border-line p-3 text-center text-sm font-bold">{t.questions}</Link>
        </div>
        <div className="lg:pt-[52px]">
        <div className="mt-4 grid grid-cols-3 gap-2 lg:mt-0">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-line p-3">
              <p className={cx("text-xl font-extrabold", k.gold && "text-gold")}>{k.value}</p>
              <p className="text-[11px] text-mute">{k.label}</p>
            </div>
          ))}
        </div>
        {L && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-line p-3">
              <p className="text-xl font-extrabold">{L.dualTeamPoints ?? "—"}</p>
              <p className="text-[11px] text-mute">{t.kDual}</p>
            </div>
            <div className="rounded-2xl border border-line p-3">
              <p className="text-xl font-extrabold">{L.carBonusPct != null ? `${L.carBonusPct}%` : "—"}</p>
              <p className="text-[11px] text-mute">{t.kCar}</p>
            </div>
            <div className="rounded-2xl border border-line p-3">
              <p className="text-xl font-extrabold">{L.guestPassesAvailable ?? "—"}</p>
              <p className="text-[11px] text-mute">Guest pass</p>
            </div>
          </div>
        )}
        <Label right={s.agenda ? undefined : "—"}>Prossimi appuntamenti</Label>
        <Card className="divide-y divide-line">
          {!s.agenda && <p className="px-4 py-4 text-sm text-mute">Dati Google non ancora ricevuti.</p>}
          {s.agenda && upcoming.length === 0 && <p className="px-4 py-4 text-sm text-mute">Nessun evento nei prossimi 7 giorni.</p>}
          {upcoming.map((e) => (
            <Link key={e.id} href="/leader/agenda" className="block px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gold">{evFmt.format(new Date(e.start))}</p>
              <p className="truncate text-sm font-bold">{e.title || "(senza titolo)"}{e.zoomUrl ? " · Zoom" : ""}</p>
            </Link>
          ))}
        </Card>
        {s.agenda?.inbox?.unreadInbox != null && <p className="mt-2 px-1 text-[11px] text-mute">Gmail: {s.agenda.inbox.unreadInbox} email non lette</p>}
        </div>
      </main>
      <BottomNav role="superadmin" active="/leader" t={t} />
    </Screen>
  );
}
