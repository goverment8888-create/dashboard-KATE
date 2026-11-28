import Link from "next/link";
import { i18n, requireAdmin } from "@/lib/auth";
import { buildAlerts, type Alert } from "@/lib/logic";
import { stateForToday, syncedLabel } from "@/lib/page-data";
import { LOCALE } from "@/lib/i18n";
import { BottomNav, Card, Icon, Label, Ring, Screen, Svg, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

const tone = {
  high: { bg: "bg-red/15", fg: "var(--color-red)", icon: Icon.alert },
  mid: { bg: "bg-amber/15", fg: "var(--color-amber)", icon: Icon.up },
  info: { bg: "bg-teal/15", fg: "var(--color-teal)", icon: Icon.list },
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
          <Svg d={Icon.arrow} size={16} color="var(--color-on-accent)" width={2.6} />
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
  const W = {
    it: { earn: "Guadagni del mese", resid: "Residui maturati questo mese", pend: "In attesa di pagamento", car: "Bonus auto", next: "Prossimo livello residui", miss: "Manca il", team: "Il team è in regola?", of: "qualificati su", ok: "Qualificati", call: "Da richiamare", callToday: "da richiamare oggi", legs: "Equilibrio delle due squadre", left: "Sinistra", right: "Destra", weak: "Debole", strong: "Forte", gap: "punti in meno: metti lì i prossimi iscritti." },
    en: { earn: "Earnings this month", resid: "Residuals earned this month", pend: "Pending payment", car: "Car bonus", next: "Next residual level", miss: "Missing", team: "Is the team qualified?", of: "qualified out of", ok: "Qualified", call: "To call", callToday: "to call today", legs: "Balance of the two teams", left: "Left", right: "Right", weak: "Weak", strong: "Strong", gap: "points behind: place the next sign-ups there." },
    ru: { earn: "Доход за месяц", resid: "Резидуалы за этот месяц", pend: "Ожидает выплаты", car: "Авто-бонус", next: "Следующий уровень резидуалов", miss: "Осталось", team: "Команда квалифицирована?", of: "квалифицированы из", ok: "Квалифицированы", call: "Позвонить", callToday: "позвонить сегодня", legs: "Баланс двух команд", left: "Левая", right: "Правая", weak: "Слабая", strong: "Сильная", gap: "очков меньше: ставьте туда новых." },
  }[lang];
  const LL = L as (typeof L & { pctNextResidual?: number; commissionsPending?: number }) | null;
  const qualified = s.team.filter((m) => m.qualified).length;
  const notQ = s.team.filter((m) => !m.qualified);
  const short = (m: { firstName?: string; lastName?: string }) => `${m.firstName ?? ""} ${(m.lastName ?? "").slice(0, 1)}.`.trim();
  const pctRes = LL?.pctNextResidual ?? null;
  const left = LL?.leftPoints ?? null, right = LL?.rightPoints ?? null;
  const weakLeft = left != null && right != null && left < right;
  const kpis = [
    { label: t.kQp, value: L?.qualificationPts ?? "—" },
    { label: t.kTeam, value: L?.teamSponsorPoints ?? "—" },
    { label: t.kDual, value: L?.dualTeamPoints ?? "—" },
    { label: "Guest pass", value: L?.guestPassesAvailable ?? "—" },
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

      <section className="grid gap-3 px-4 pt-5 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm font-bold text-mute">{W.earn}</p>
          <p className="mt-1 text-[44px] font-extrabold leading-none tracking-tight">{L?.residualBalance != null ? `$${L.residualBalance}` : "—"}</p>
          <p className="mt-1.5 text-[13px] text-mute-2">{W.resid}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-ink-3 px-3 py-2.5"><p className="text-xs text-mute-2">{W.pend}</p><p className="text-xl font-extrabold">{LL?.commissionsPending != null ? `$${LL.commissionsPending}` : "—"}</p></div>
            <div className="rounded-xl bg-ink-3 px-3 py-2.5"><p className="text-xs text-mute-2">{W.car}</p><p className="text-xl font-extrabold">{L?.carBonusPct != null ? `${L.carBonusPct}%` : "—"}</p></div>
          </div>
          {pctRes != null && (
            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-ink-3 p-4">
              <div className="grid h-[132px] w-[132px] shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-teal) 0 ${pctRes}%, var(--color-track) ${pctRes}% 100%)` }}>
                <div className="grid h-[98px] w-[98px] place-items-center rounded-full bg-ink-3 text-[34px] font-extrabold tracking-tight">{pctRes}%</div>
              </div>
              <div><p className="text-[17px] font-extrabold leading-snug">{W.next}</p><p className="mt-1.5 text-[15px] font-bold text-amber">{W.miss} {100 - pctRes}%</p></div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-sm font-bold text-mute">{W.team}</p>
          <p className="mt-1 flex items-baseline gap-2"><span className="text-[44px] font-extrabold leading-none">{qualified}</span><span className="text-base font-semibold text-mute-2">{W.of} {s.team.length}</span></p>
          <div className="mt-3 flex flex-wrap gap-[7px]" aria-hidden>
            {[...s.team].sort((a, b) => Number(b.qualified) - Number(a.qualified)).map((m, i) => <span key={i} className={cx("h-[18px] w-[18px] rounded-full", m.qualified ? "bg-teal" : "bg-red")} />)}
          </div>
          <div className="mt-2.5 flex gap-4 text-xs font-semibold text-mute">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal" />{W.ok}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red" />{W.call}</span>
          </div>
          {notQ.length > 0 && (
            <Link href="/leader/team?f=1" className="mt-4 block rounded-2xl bg-red/10 p-3">
              <p className="text-sm font-extrabold text-red">{notQ.length} {W.callToday}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">{notQ.slice(0, 8).map(short).join(", ")}</p>
            </Link>
          )}
        </Card>

        {left != null && right != null && (
          <Card className="p-5">
            <p className="text-sm font-bold text-mute">{W.legs}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[{ n: W.left, v: left, weak: weakLeft }, { n: W.right, v: right, weak: !weakLeft }].map((x) => (
                <div key={x.n} className={cx("rounded-2xl p-3", x.weak ? "bg-amber/10" : "bg-teal/10")}>
                  <p className={cx("text-[13px] font-bold", x.weak ? "text-amber" : "text-teal")}>{x.n}</p>
                  <p className={cx("mt-0.5 text-[32px] font-extrabold leading-tight", x.weak ? "text-amber" : "text-teal")}>{x.v}</p>
                  <p className={cx("text-xs font-bold", x.weak ? "text-amber" : "text-teal")}>{x.weak ? `▼ ${W.weak}` : `▲ ${W.strong}`}</p>
                </div>
              ))}
            </div>
            {left !== right && <p className="mt-3 text-[13px] leading-relaxed text-mute"><b className="text-cream">{Math.abs(right - left)}</b> {W.gap}</p>}
          </Card>
        )}
      </section>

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
        <div className="mt-4 grid grid-cols-2 gap-2 lg:mt-0">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl bg-ink-2 p-3">
              <p className="text-xl font-extrabold">{k.value}</p>
              <p className="text-[11px] text-mute">{k.label}</p>
            </div>
          ))}
        </div>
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
