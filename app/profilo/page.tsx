import { i18n, requireSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { BottomNav, Card, Initials, Screen, TopBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const me = await requireSession();
  const { lang, t } = await i18n();
  return (
    <Screen>
      <TopBar lang={lang} />
      <header className="flex items-center gap-3 px-5 pt-6">
        <Initials name={me.name} size={52} />
        <h1 className="text-2xl font-extrabold">{me.name}</h1>
      </header>
      <main className="flex flex-col gap-2.5 px-4 pt-6">
        <Card className="px-4 py-4 text-sm text-mute">{t.installHint}</Card>
        <form action={logoutAction}>
          <button className="h-[52px] w-full rounded-2xl border border-line text-[15px] font-bold text-red">{t.logout}</button>
        </form>
      </main>
      <BottomNav role={me.role} active="/profilo" t={t} />
    </Screen>
  );
}
