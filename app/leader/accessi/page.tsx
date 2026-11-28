import { i18n, requireAdmin } from "@/lib/auth";
import { toggleActiveAction } from "@/lib/actions";
import { loadState } from "@/lib/store";
import { fullName } from "@/lib/logic";
import { tgCode } from "@/lib/tg";
import { LOCALE } from "@/lib/i18n";
import { InviteButton } from "@/components/client";
import { BottomNav, Card, Initials, Label, Screen, TopBar, cx } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AccessPage() {
  const me = await requireAdmin();
  const { lang, t } = await i18n();
  const s = await loadState();
  const fmt = (iso?: string | null) => (iso ? new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "short" }).format(new Date(iso)) : null);
  const linked = new Set(s.members.map((m) => m.mwrUsername?.toLowerCase()).filter(Boolean));
  const notInvited = s.team.filter((m) => !linked.has(m.username.toLowerCase()));
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6">
        <h1 className="text-[28px] font-extrabold">{t.access}</h1>
      </header>
      <main className="px-4">
        <Label>{t.team}</Label>
        <Card className="divide-y divide-line">
          {s.members.map((m) => (
            <div key={m.id} className={cx("flex items-center gap-3 px-4 py-3", !m.active && "opacity-50")}>
              <Initials name={m.name} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{m.name}</p>
                <p className="truncate text-[11px] text-mute">{m.role === "superadmin" ? "SUPERADMIN" : m.mwrUsername ? t.linked : "—"} · {m.lastSeen ? `${t.lastSeen} ${fmt(m.lastSeen)}` : t.neverSeen}</p>
                {m.role === "member" && (
                  <p className="truncate text-[11px] text-mute">
                    Telegram: {m.telegramId ? <span className="font-bold text-teal">collegato{m.telegramName ? ` (${m.telegramName})` : ""}</span> : <>codice <span className="font-mono font-bold text-gold">/start {tgCode(m.id)}</span>{s.botUsername && <> · <a className="underline" href={`https://t.me/${s.botUsername}?start=${tgCode(m.id)}`}>t.me/{s.botUsername}</a></>}</>}
                  </p>
                )}
              </div>
              {m.id !== me.memberId && (
                <>
                  <InviteButton memberId={m.id} label={m.pinHash ? t.resetPin : t.invite} copyLabel={t.copy} />
                  <form action={toggleActiveAction}>
                    <input type="hidden" name="memberId" value={m.id} />
                    <button aria-label={m.active ? t.disable : t.enable} className="grid h-9 w-9 place-items-center rounded-full border border-line text-xs text-mute">{m.active ? "⏻" : "↺"}</button>
                  </form>
                </>
              )}
            </div>
          ))}
        </Card>

        {notInvited.length > 0 && (
          <>
            <Label right={String(notInvited.length)}>Biz Center</Label>
            <Card className="divide-y divide-line">
              {notInvited.map((m) => (
                <div key={m.username} className="flex items-center gap-3 px-4 py-3">
                  <Initials name={fullName(m)} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{fullName(m)}</p>
                    <p className="truncate text-[11px] text-mute">{t.lvl} {m.level} · {m.country}</p>
                  </div>
                  <InviteButton username={m.username} label={t.invite} copyLabel={t.copy} />
                </div>
              ))}
            </Card>
          </>
        )}
      </main>
      <BottomNav role="superadmin" active="/leader/accessi" t={t} />
    </Screen>
  );
}
