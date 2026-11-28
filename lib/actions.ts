"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearSession, getLang, getTheme, hashPin, rememberedUser, requireAdmin, requireSession, setLangCookie, setSessionCookie, setThemeCookie } from "./auth";
import { loadState, putFile, updateState } from "./store";
import { today } from "./dates";
import { DICTS, LANGS } from "./i18n";
import { fullName } from "./logic";
import { REPORT_FIELDS, type DailyReport, type Lang } from "./types";

export type FormState = { ok?: boolean; error?: string; message?: string; link?: string };

const attempts = new Map<string, { n: number; until: number }>();

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const t = DICTS[await getLang()];
  const id = String(fd.get("memberId") || (await rememberedUser()) || "");
  const pin = String(fd.get("pin") || "").replace(/\D/g, "");
  const a = attempts.get(id);
  if (a && a.until > Date.now()) return { error: t.tooMany };
  const s = await loadState();
  const m = s.members.find((x) => x.id === id && x.active);
  if (!m || !m.pinHash || m.pinHash !== hashPin(id, pin)) {
    const n = (a?.n ?? 0) + 1;
    attempts.set(id, { n, until: n >= 5 ? Date.now() + 5 * 60_000 : 0 });
    return { error: t.wrongPin };
  }
  attempts.delete(id);
  await updateState((st) => {
    const x = st.members.find((y) => y.id === id);
    if (x) x.lastSeen = new Date().toISOString();
  });
  await setSessionCookie(m);
  redirect(m.role === "superadmin" ? "/leader" : "/oggi");
}

export async function switchUserAction() {
  await clearSession(true);
  redirect("/login");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function toggleThemeAction() {
  await setThemeCookie((await getTheme()) === "light" ? "dark" : "light");
  revalidatePath("/", "layout");
}

export async function setLangAction(fd: FormData) {
  const l = String(fd.get("lang")) as Lang;
  if (LANGS.includes(l)) await setLangCookie(l);
  revalidatePath("/", "layout");
}

const num = (v: FormDataEntryValue | null) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 999) : 0;
};

export async function saveReportAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireSession();
  const t = DICTS[await getLang()];
  const r: DailyReport = { memberId: s.memberId, date: today(), contatti: 0, followup: 0, presentazioni: 0, guestPass: 0, iscrizioni: 0, note: null };
  for (const f of REPORT_FIELDS) r[f.key] = num(fd.get(f.key));
  const answer = String(fd.get("answer") || "").trim().slice(0, 2000);
  const qid = String(fd.get("questionId") || "");
  await updateState((st) => {
    st.reports = st.reports.filter((x) => !(x.memberId === r.memberId && x.date === r.date));
    st.reports.push(r);
    if (answer && qid && st.questions.some((q) => q.id === qid)) {
      st.answers = st.answers.filter((a) => !(a.questionId === qid && a.memberId === s.memberId));
      st.answers.push({ questionId: qid, memberId: s.memberId, date: r.date, text: answer, createdAt: new Date().toISOString() });
    }
  });
  revalidatePath("/oggi");
  revalidatePath("/leader");
  return { ok: true, message: t.saved };
}

export async function saveAnswerAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireSession();
  const t = DICTS[await getLang()];
  const qid = String(fd.get("questionId") || "");
  const text = String(fd.get("answer") || "").trim().slice(0, 2000);
  if (!text) return { error: t.answer };
  await updateState((st) => {
    if (!st.questions.some((q) => q.id === qid)) return;
    st.answers = st.answers.filter((a) => !(a.questionId === qid && a.memberId === s.memberId));
    st.answers.push({ questionId: qid, memberId: s.memberId, date: today(), text, createdAt: new Date().toISOString() });
  });
  revalidatePath("/oggi");
  return { ok: true, message: t.saved };
}

export async function uploadAction(_: FormState, fd: FormData): Promise<FormState> {
  const s = await requireSession();
  const t = DICTS[await getLang()];
  const files = fd.getAll("file").filter((f): f is File => typeof f === "object" && "arrayBuffer" in f && f.size > 0);
  if (!files.length) return { error: t.upload };
  const metas = [];
  for (const f of files.slice(0, 10)) {
    if (f.size > 8 * 1024 * 1024) return { error: `${f.name} > 8 MB` };
    const id = randomUUID();
    await putFile(id, await f.arrayBuffer(), f.type);
    metas.push({ id, memberId: s.memberId, date: today(), name: f.name.slice(0, 120), size: f.size, type: f.type || "application/octet-stream", note: null, createdAt: new Date().toISOString() });
  }
  await updateState((st) => {
    st.files.push(...metas);
  });
  revalidatePath("/file");
  revalidatePath("/leader");
  return { ok: true, message: t.uploaded };
}

export async function addQuestionAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = DICTS[await getLang()];
  const text = String(fd.get("text") || "").trim().slice(0, 500);
  const target = String(fd.get("memberId") || "");
  if (text.length < 3) return { error: t.addQuestion };
  await updateState((st) => {
    st.questions.push({ id: randomUUID(), date: today(), memberId: target || null, text, source: "leader", reason: null });
  });
  revalidatePath("/leader/domande");
  revalidatePath("/oggi");
  return { ok: true, message: t.saved };
}

export async function deleteQuestionAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "");
  await updateState((st) => {
    st.questions = st.questions.filter((q) => q.id !== id);
    st.answers = st.answers.filter((a) => a.questionId !== id);
  });
  revalidatePath("/leader/domande");
}

export async function inviteAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const t = DICTS[await getLang()];
  const username = String(fd.get("username") || "");
  const memberIdIn = String(fd.get("memberId") || "");
  const token = randomBytes(18).toString("base64url");
  const base = process.env.APP_URL || "https://dashboard-kate-chi.vercel.app";
  await updateState((st) => {
    let m = memberIdIn ? st.members.find((x) => x.id === memberIdIn) : st.members.find((x) => x.mwrUsername && x.mwrUsername.toLowerCase() === username.toLowerCase());
    if (!m) {
      const tm = st.team.find((x) => x.username.toLowerCase() === username.toLowerCase());
      if (!tm) throw new Error("not found");
      let id = (tm.firstName + "-" + tm.lastName).toLowerCase().normalize("NFD").replace(/[^\w-]+/g, "").replace(/_/g, "");
      if (st.members.some((x) => x.id === id)) id += "-" + tm.username.toLowerCase().replace(/\W+/g, "");
      m = { id, name: fullName(tm), role: "member", mwrUsername: tm.username, pinHash: "", active: true, lang: "it", createdAt: new Date().toISOString() };
      st.members.push(m);
    }
    const mid = m.id;
    st.invites = st.invites.filter((i) => i.memberId !== mid);
    st.invites.push({ token, memberId: mid, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(), usedAt: null });
  });
  revalidatePath("/leader/accessi");
  return { ok: true, message: t.inviteReady, link: `${base}/invito/${token}` };
}

export async function toggleActiveAction(fd: FormData) {
  const me = await requireAdmin();
  const id = String(fd.get("memberId") || "");
  if (id === me.memberId) return;
  await updateState((st) => {
    const m = st.members.find((x) => x.id === id);
    if (m) m.active = !m.active;
  });
  revalidatePath("/leader/accessi");
}

export async function acceptInviteAction(_: FormState, fd: FormData): Promise<FormState> {
  const t = DICTS[await getLang()];
  const token = String(fd.get("token") || "");
  const pin = String(fd.get("pin") || "").replace(/\D/g, "");
  const pin2 = String(fd.get("pin2") || "").replace(/\D/g, "");
  if (pin.length !== 4) return { error: t.setPin };
  if (pin !== pin2) return { error: t.pinMismatch };
  const member = await updateState((st) => {
    const inv = st.invites.find((i) => i.token === token && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
    if (!inv) return null;
    const m = st.members.find((x) => x.id === inv.memberId && x.active);
    if (!m) return null;
    m.pinHash = hashPin(m.id, pin);
    m.lastSeen = new Date().toISOString();
    inv.usedAt = new Date().toISOString();
    return { ...m };
  });
  if (!member) return { error: t.inviteInvalid };
  await setSessionCookie(member);
  redirect(member.role === "superadmin" ? "/leader" : "/oggi");
}

export async function toggleRemindersAction() {
  await requireAdmin();
  await updateState((st) => {
    st.remindersEnabled = !st.remindersEnabled;
  });
  revalidatePath("/leader/riunione");
}
