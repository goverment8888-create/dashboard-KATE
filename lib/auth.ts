import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Lang, Member, Session } from "./types";
import { loadState } from "./store";
import { DICTS, LANGS } from "./i18n";
export { hashPin } from "./pin";

const COOKIE = "tk_session";
const USER = "tk_user";
const LANG = "tk_lang";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET mancante");
    return "dev-secret-solo-locale";
  }
  return s;
}
const sign = (p: string) => createHmac("sha256", secret()).update(p).digest("base64url");

function decode(token: string | undefined): string | null {
  if (!token) return null;
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig) return null;
  const a = Buffer.from(sign(`${id}.${exp}`));
  const b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return id;
}

const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: MAX_AGE };

export async function setSessionCookie(m: Member) {
  const jar = await cookies();
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  jar.set(COOKIE, `${m.id}.${exp}.${sign(`${m.id}.${exp}`)}`, opts);
  jar.set(USER, m.id, opts);
}

export async function clearSession(forgetUser = false) {
  const jar = await cookies();
  jar.delete(COOKIE);
  if (forgetUser) jar.delete(USER);
}

export async function rememberedUser(): Promise<string | null> {
  return (await cookies()).get(USER)?.value ?? null;
}

export async function getSession(): Promise<Session | null> {
  const id = decode((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  const m = (await loadState()).members.find((x) => x.id === id);
  if (!m || !m.active) return null;
  return { memberId: m.id, role: m.role, name: m.name };
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

export async function requireAdmin(): Promise<Session> {
  const s = await requireSession();
  if (s.role !== "superadmin") redirect("/oggi");
  return s;
}

const THEME = "tk_theme";
export async function getTheme(): Promise<"dark" | "light"> {
  return (await cookies()).get(THEME)?.value === "light" ? "light" : "dark";
}
export async function setThemeCookie(t: "dark" | "light") {
  (await cookies()).set(THEME, t, { ...opts, httpOnly: false });
}

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG)?.value as Lang | undefined;
  return v && LANGS.includes(v) ? v : "it";
}

export async function setLangCookie(l: Lang) {
  (await cookies()).set(LANG, l, { ...opts, httpOnly: false });
}

export async function i18n() {
  const lang = await getLang();
  return { lang, t: DICTS[lang] };
}
