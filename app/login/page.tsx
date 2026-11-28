import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, i18n, rememberedUser } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { switchUserAction } from "@/lib/actions";
import { PinLogin } from "@/components/client";
import { Initials, TopBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  if (await getSession()) redirect("/");
  const { lang, t } = await i18n();
  const s = await loadState();
  const sp = await searchParams;
  const users = s.members.filter((m) => m.active && m.pinHash);
  const id = sp.u || (await rememberedUser()) || (users.length === 1 ? users[0].id : null);
  const who = users.find((m) => m.id === id);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <TopBar lang={lang} />
      <div className="flex flex-col items-center px-5 pt-14 text-center">
        <svg width="64" height="72" viewBox="0 0 64 72" aria-hidden>
          <path d="M32 2l28 10v22c0 18-12 30-28 36C16 64 4 52 4 34V12z" fill="var(--color-shield)" stroke="var(--color-gold)" strokeWidth="2" />
          <path d="M32 22l4.5 9.5 10.5 1.5-7.6 7.2 1.9 10.3L32 45.5l-9.3 5 1.9-10.3L17 33l10.5-1.5z" fill="var(--color-gold)" />
        </svg>
        <h1 className="mt-5 text-[26px] font-extrabold">{who ? who.name : "Team Katryn"}</h1>
        <p className="mt-1 text-sm text-mute">{who ? t.pinTitle : t.whoAreYou}</p>
      </div>
      {who ? (
        <div className="mt-8 px-5">
          <PinLogin memberId={who.id} del="⌫" />
        </div>
      ) : (
        <ul className="mx-auto mt-8 grid w-full max-w-sm grid-cols-3 gap-3 px-5">
          {users.map((m) => (
            <li key={m.id}>
              <Link href={`/login?u=${m.id}`} className="flex flex-col items-center gap-2 rounded-2xl bg-ink-2 p-3 text-center text-[13px] font-bold">
                <Initials name={m.name} size={44} />
                <span className="line-clamp-2">{m.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="flex-1" />
      <div className="bottom-safe flex flex-col items-center gap-3 px-5 pb-6 text-center text-[13px] text-mute">
        {who && users.length > 1 && (
          <form action={switchUserAction}>
            <button className="min-h-[44px] font-semibold text-gold">{t.other}</button>
          </form>
        )}
        <span>{t.pinForgot}</span>
      </div>
    </main>
  );
}
