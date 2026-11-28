import Link from "next/link";
import type { ReactNode } from "react";
import { setLangAction, toggleThemeAction } from "@/lib/actions";
import { getTheme } from "@/lib/auth";
import { LANGS, type T } from "@/lib/i18n";
import type { Lang, Role } from "@/lib/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function LangSwitch({ lang }: { lang: Lang }) {
  return (
    <form action={setLangAction} className="flex gap-1 rounded-full bg-ink-2 p-[3px]">
      {LANGS.map((l) => (
        <button key={l} name="lang" value={l} aria-pressed={l === lang} className={cx("min-h-[30px] rounded-full px-2.5 text-[11px] font-extrabold uppercase", l === lang ? "bg-gold text-ink" : "text-mute")}>
          {l}
        </button>
      ))}
    </form>
  );
}

export function ThemeSwitch({ theme }: { theme: "dark" | "light" }) {
  const light = theme === "light";
  return (
    <form action={toggleThemeAction}>
      <button aria-label={light ? "Tema scuro" : "Tema chiaro"} title={light ? "Tema scuro" : "Tema chiaro"} className="grid h-9 w-9 place-items-center rounded-full bg-ink-2 text-gold">
        <Svg size={18} d={light ? <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /> : <path d="M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 100-8 4 4 0 000 8z" />} />
      </button>
    </form>
  );
}

export async function TopBar({ lang }: { lang: Lang }) {
  const theme = await getTheme();
  return (
    <div className="pt-safe sticky top-0 z-30 bg-ink/90 backdrop-blur lg:static lg:bg-transparent lg:backdrop-blur-none">
      <div className="flex items-center justify-between px-5 pt-3 pb-3 lg:justify-end lg:pt-5">
        <span className="text-[13px] font-extrabold tracking-[0.18em] text-gold lg:hidden">TEAM KATRYN</span>
        <div className="flex items-center gap-2">
          <LangSwitch lang={lang} />
          <ThemeSwitch theme={theme} />
        </div>
      </div>
    </div>
  );
}

export function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-6 mb-2.5 flex items-baseline justify-between px-1">
      <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-mute">{children}</h2>
      {right && <span className="text-[11px] text-mute-2">{right}</span>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-[18px] bg-ink-2", className)}>{children}</section>;
}

export function Initials({ name, size = 38 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className="grid shrink-0 place-items-center rounded-xl bg-ink-3 font-extrabold text-gold" style={{ width: size, height: size, fontSize: size * 0.34 }} aria-hidden>
      {ini}
    </span>
  );
}

export function Ring({ pct, top, bottom, size = 76 }: { pct: number; top: string; bottom?: string; size?: number }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth="7" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-gold)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, pct) / 100)} />
      </svg>
      <span className="absolute flex flex-col items-center leading-tight">
        <span className="text-[15px] font-extrabold">{top}</span>
        {bottom && <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-gold">{bottom}</span>}
      </span>
    </span>
  );
}

export const Icon = {
  alert: <path d="M12 8v5M12 17h.01M12 3a9 9 0 100 18 9 9 0 000-18z" />,
  up: <path d="M12 3v18M5 9l7-6 7 6" />,
  bolt: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />,
  list: <path d="M4 6h16M4 12h10M4 18h6" />,
  clock: <path d="M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" />,
  team: <path d="M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c1.9.8 3.1 2.6 3.5 5.2" />,
  chat: <path d="M21 12a8 8 0 01-11.6 7.2L4 20l1-4.6A8 8 0 1121 12z" />,
  lock: <path d="M5 10h14v10H5zM8 10V7a4 4 0 018 0v3" />,
  file: <path d="M14 3H6v18h12V7zM14 3v4h4" />,
  user: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};

export function Svg({ d, size = 20, color = "currentColor", width = 2 }: { d: ReactNode; size?: number; color?: string; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d}
    </svg>
  );
}

export function BottomNav({ role, active, t }: { role: Role; active: string; t: T }) {
  const items =
    role === "superadmin"
      ? [
          { href: "/leader", label: t.today, icon: Icon.clock },
          { href: "/leader/agenda", label: t.agenda, icon: Icon.list },
          { href: "/leader/settimana", label: t.week, icon: Icon.up },
          { href: "/leader/riunione", label: "Riunione", icon: Icon.bolt, desk: true },
          { href: "/leader/team", label: t.team, icon: Icon.team },
          { href: "/leader/domande", label: t.questions, icon: Icon.chat, desk: true },
          { href: "/leader/accessi", label: t.access, icon: Icon.lock },
        ]
      : [
          { href: "/oggi", label: t.today, icon: Icon.clock },
          { href: "/file", label: t.files, icon: Icon.file },
          { href: "/profilo", label: t.profile, icon: Icon.user },
        ];
  return (
    <nav className="bottom-safe fixed inset-x-0 bottom-0 z-30 px-4 lg:inset-y-0 lg:right-auto lg:w-60 lg:border-r lg:border-line lg:bg-ink-2/60 lg:px-3 lg:pt-6 lg:pb-6">
      <p className="hidden px-3 pb-6 text-[13px] font-extrabold tracking-[0.18em] text-gold lg:block">TEAM KATRYN</p>
      <ul className="mx-auto flex max-w-md rounded-[22px] bg-ink-2/95 p-1.5 shadow-nav backdrop-blur lg:max-w-none lg:flex-col lg:gap-1 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:border-0 lg:backdrop-blur-none">
        {items.map((it) => {
          const on = active === it.href;
          return (
            <li key={it.href} className={cx("flex-1 lg:flex-none", "desk" in it && it.desk && "hidden lg:block")}>
              <Link href={it.href} className={cx("flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold lg:min-h-[44px] lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm", on ? "bg-ink-3 text-gold" : "text-mute lg:hover:bg-ink-3/60 lg:hover:text-cream")}>
                <Svg d={it.icon} />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="pb-nav mx-auto min-h-dvh max-w-md lg:max-w-none lg:pb-12 lg:pl-60">
      <div className="lg:mx-auto lg:max-w-6xl lg:px-6">{children}</div>
    </div>
  );
}
