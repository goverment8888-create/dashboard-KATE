import { i18n, requireSession } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { UploadButton } from "@/components/client";
import { BottomNav, Card, Screen, TopBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function FilesPage() {
  const me = await requireSession();
  const { lang, t } = await i18n();
  const s = await loadState();
  const files = s.files.filter((f) => me.role === "superadmin" || f.memberId === me.memberId).slice(-50).reverse();
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? id;
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="px-5 pt-6">
        <h1 className="text-[28px] font-extrabold">{t.files}</h1>
      </header>
      <main className="flex flex-col gap-2.5 px-4 pt-4">
        <UploadButton label={t.upload} />
        <Card className="divide-y divide-line">
          {files.map((f) => (
            <a key={f.id} href={`/api/files/${f.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-3 text-[10px] font-extrabold uppercase text-gold">{f.name.split(".").pop()?.slice(0, 4)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{f.name}</span>
                <span className="block text-[11px] text-mute">{me.role === "superadmin" ? `${name(f.memberId)} · ` : ""}{f.date.slice(5)}</span>
              </span>
            </a>
          ))}
          {!files.length && <p className="px-4 py-5 text-center text-sm text-mute">{t.noFiles}</p>}
        </Card>
      </main>
      <BottomNav role={me.role} active="/file" t={t} />
    </Screen>
  );
}
