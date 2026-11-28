import { i18n } from "@/lib/auth";
import { loadState } from "@/lib/store";
import { InviteAccept } from "@/components/client";
import { TopBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { lang, t } = await i18n();
  const s = await loadState();
  const inv = s.invites.find((i) => i.token === token && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
  const m = inv ? s.members.find((x) => x.id === inv.memberId && x.active) : null;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <TopBar lang={lang} />
      <div className="px-5 pt-14 text-center">
        <p className="text-sm text-mute">{t.welcome}</p>
        <h1 className="mt-1 text-[26px] font-extrabold">{m ? m.name : "Team Katryn"}</h1>
      </div>
      <div className="mt-8 px-5">
        {m ? <InviteAccept token={token} labels={{ setPin: t.setPin, repeat: t.repeatPin, del: "⌫" }} /> : <p className="text-center font-semibold text-red">{t.inviteInvalid}</p>}
      </div>
      <p className="bottom-safe mt-auto px-5 pb-6 text-center text-[13px] text-mute">{t.installHint}</p>
    </main>
  );
}
