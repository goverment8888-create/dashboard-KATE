import Link from "next/link";
import { i18n, requireAdmin } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { fullName } from "@/lib/logic";
import { BottomNav, Card, Initials, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireAdmin();
  const { lang, t } = await i18n();
  const s = await loadState();
  const f = Number((await searchParams).f || 0);
  const rows = s.team
    .filter((m) => f === 0 || (f === 1 && !m.qualified) || (f === 2 && m.level === 1))
    .sort((a, b) => Number(a.qualified) - Number(b.qualified) || a.level - b.level || b.teamPoints - a.teamPoints);
  const byUser = new Map(s.members.filter((m) => m.mwrUsername).map((m) => [m.mwrUsername!.toLowerCase(), m]));
  const q = s.team.filter((m) => m.qualified).length;
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6">
        <h1 className="text-[28px] font-extrabold">{t.team}</h1>
        <p className="mt-0.5 text-[13px] text-mute">{s.team.length} · {q} {t.qualified}</p>
      </header>
      <nav className="flex gap-1.5 px-4 pt-4" aria-label={t.team}>
        {[t.all, t.attention, t.direct].map((label, i) => (
          <Link key={i} href={`/leader/team?f=${i}`} className={cx("min-h-[36px] rounded-full px-3.5 py-2 text-xs font-bold", i === f ? "bg-cream text-ink" : "border border-line")}>{label}</Link>
        ))}
      </nav>
      <div className="hidden px-4 pt-4 lg:block">
        {rows.length > 0 && (
          <Card className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-[13px]">
              <thead className="border-b border-line text-[11px] uppercase tracking-[0.1em] text-mute">
                <tr>
                  {["Nome", t.lvl, "Paese", "Rango", "Punti team", "Clienti", "Ingresso", "Sponsor", "Stato"].map((h) => (<th key={h} className="px-3 py-3 font-bold">{h}</th>))}
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const app = byUser.get(m.username.toLowerCase());
                  return (
                    <tr key={m.username} className="border-b border-line/60 last:border-0 hover:bg-ink-3/50">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Initials name={fullName(m)} size={30} />
                          {app ? <Link href={`/leader/membro/${app.id}`} className="font-bold hover:text-gold">{fullName(m)}</Link> : <span className="font-bold">{fullName(m)}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">{m.level}</td>
                      <td className="px-3 py-2.5">{m.country}</td>
                      <td className="px-3 py-2.5">{m.rank}{m.turbo ? " · Turbo" : ""}</td>
                      <td className="px-3 py-2.5 font-extrabold">{m.teamPoints}</td>
                      <td className="px-3 py-2.5">{m.customers}</td>
                      <td className="px-3 py-2.5 text-mute">{m.joinDate ?? "—"}</td>
                      <td className="px-3 py-2.5 text-mute">{m.sponsor || "—"}</td>
                      <td className={cx("px-3 py-2.5 font-bold", m.qualified ? "text-teal" : "text-red")}>{m.qualified ? t.ok : t.notQ}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </div>
      <main className="flex flex-col gap-1.5 px-4 pt-3 lg:hidden">
        {!rows.length && <Card className="px-4 py-5 text-center text-sm text-mute">{t.noTeam}</Card>}
        {rows.map((m) => {
          const app = byUser.get(m.username.toLowerCase());
          const inner = (
            <Card className="flex items-center gap-3 px-3 py-2.5">
              <Initials name={fullName(m)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{fullName(m)}</p>
                <p className="truncate text-[11px] text-mute">{t.lvl} {m.level} · {m.country} · {m.rank}{m.turbo ? " · Turbo" : ""}</p>
              </div>
              <div className="text-right">
                <p className="text-[15px] font-extrabold">{m.teamPoints}</p>
                <p className={cx("text-[11px] font-bold", m.qualified ? "text-teal" : "text-red")}>{m.qualified ? t.ok : t.notQ}</p>
              </div>
            </Card>
          );
          return app ? <Link key={m.username} href={`/leader/membro/${app.id}`}>{inner}</Link> : <div key={m.username}>{inner}</div>;
        })}
      </main>
      <BottomNav role="superadmin" active="/leader/team" t={t} />
    </Screen>
  );
}
