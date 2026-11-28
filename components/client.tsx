"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/actions";
import { acceptInviteAction, addQuestionAction, inviteAction, loginAction, saveAnswerAction, saveReportAction, uploadAction } from "@/lib/actions";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

function Msg({ s }: { s: FormState }) {
  if (s.error) return <p className="mt-3 text-center text-sm font-semibold text-red">{s.error}</p>;
  if (s.message) return <p className="mt-3 text-center text-sm font-semibold text-teal">{s.message}</p>;
  return null;
}

function GoldButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cx("h-[52px] w-full rounded-2xl bg-gold text-[15px] font-extrabold text-ink active:scale-[0.98] disabled:opacity-60", className)}>
      {pending ? "…" : children}
    </button>
  );
}

function Keypad({ value, setValue, max, del }: { value: string; setValue: (v: string) => void; max: number; del: string }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
  return (
    <div className="mx-auto grid max-w-[300px] grid-cols-3 gap-3">
      {keys.map((k, i) =>
        k === "" ? (
          <span key={i} />
        ) : (
          <button key={i} type="button" aria-label={k === "⌫" ? del : k} onClick={() => setValue(k === "⌫" ? value.slice(0, -1) : value.length < max ? value + k : value)} className={cx("h-16 rounded-full text-2xl font-bold active:scale-95", k === "⌫" ? "text-mute" : "bg-ink-2")}>
            {k}
          </button>
        )
      )}
    </div>
  );
}

function Dots({ n, max = 4 }: { n: number; max?: number }) {
  return (
    <div className="flex justify-center gap-3.5" aria-hidden>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cx("h-3.5 w-3.5 rounded-full", i < n ? "bg-gold" : "border-2 border-[#3a5466]")} />
      ))}
    </div>
  );
}

export function PinLogin({ memberId, del }: { memberId: string; del: string }) {
  const [state, action] = useActionState(loginAction, {});
  const [pin, setPin] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const set = (v: string) => {
    setPin(v);
    if (v.length === 4) setTimeout(() => form.current?.requestSubmit(), 120);
  };
  return (
    <form ref={form} action={(fd) => { setPin(""); return action(fd); }}>
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="pin" value={pin} />
      <Dots n={pin.length} />
      <Msg s={state} />
      <div className="mt-7">
        <Keypad value={pin} setValue={set} max={4} del={del} />
      </div>
    </form>
  );
}

export function InviteAccept({ token, labels }: { token: string; labels: { setPin: string; repeat: string; del: string } }) {
  const [state, action] = useActionState(acceptInviteAction, {});
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const step2 = a.length === 4;
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="pin" value={a} />
      <input type="hidden" name="pin2" value={b} />
      <p className="mb-5 text-center text-sm text-mute">{step2 ? labels.repeat : labels.setPin}</p>
      <Dots n={step2 ? b.length : a.length} />
      <Msg s={state} />
      <div className="mt-7">
        <Keypad value={step2 ? b : a} setValue={(v) => { if (step2) { setB(v); if (v.length === 4) setTimeout(() => form.current?.requestSubmit(), 120); } else setA(v); }} max={4} del={labels.del} />
      </div>
    </form>
  );
}

export function DailyForm({ initial, question, labels }: { initial: Record<string, number>; question: { id: string; text: string; answer: string } | null; labels: { fields: { key: string; label: string }[]; send: string; q: string; ph: string } }) {
  const [state, action] = useActionState(saveReportAction, {});
  const [v, setV] = useState<Record<string, number>>(initial);
  return (
    <form action={action}>
      <div className="grid grid-cols-3 gap-2">
        {labels.fields.map((f) => (
          <div key={f.key} className="flex flex-col items-center gap-1.5 rounded-2xl bg-ink-2 px-2 py-3">
            <input type="hidden" name={f.key} value={v[f.key] ?? 0} />
            <span className="text-[26px] font-extrabold">{v[f.key] ?? 0}</span>
            <span className="text-[11px] text-mute">{f.label}</span>
            <div className="flex gap-1">
              <button type="button" aria-label={`− ${f.label}`} onClick={() => setV({ ...v, [f.key]: Math.max(0, (v[f.key] ?? 0) - 1) })} className="h-9 w-9 rounded-full bg-ink-3 text-lg font-bold text-mute">−</button>
              <button type="button" aria-label={`+ ${f.label}`} onClick={() => setV({ ...v, [f.key]: (v[f.key] ?? 0) + 1 })} className="h-9 w-11 rounded-full bg-gold text-lg font-extrabold text-ink">+</button>
            </div>
          </div>
        ))}
      </div>
      {question && (
        <div className="mt-3 rounded-[18px] border border-line p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold">{labels.q}</p>
          <p className="mt-1.5 text-[15px] font-bold leading-snug">{question.text}</p>
          <input type="hidden" name="questionId" value={question.id} />
          <textarea name="answer" defaultValue={question.answer} rows={2} aria-label={question.text} placeholder={labels.ph} className="mt-2.5 w-full resize-none rounded-xl border border-line bg-ink px-3 py-2.5 text-cream outline-none focus:border-gold" />
        </div>
      )}
      <GoldButton className="mt-3">{labels.send}</GoldButton>
      <Msg s={state} />
    </form>
  );
}

export function AnswerForm({ q, answer, labels }: { q: { id: string; text: string }; answer: string; labels: { ph: string; send: string } }) {
  const [state, action] = useActionState(saveAnswerAction, {});
  return (
    <form action={action} className="rounded-[18px] border border-line p-4">
      <p className="text-[15px] font-bold leading-snug">{q.text}</p>
      <input type="hidden" name="questionId" value={q.id} />
      <textarea name="answer" defaultValue={answer} rows={2} aria-label={q.text} placeholder={labels.ph} className="mt-2.5 w-full resize-none rounded-xl border border-line bg-ink px-3 py-2.5 text-cream outline-none focus:border-gold" />
      <button className="mt-2 h-11 w-full rounded-xl bg-ink-3 text-sm font-bold text-gold">{labels.send}</button>
      <Msg s={state} />
    </form>
  );
}

export function UploadButton({ label }: { label: string }) {
  const [state, action] = useActionState(uploadAction, {});
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action}>
      <label className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line bg-ink-2 text-[15px] font-bold">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
        {label}
        <input type="file" name="file" multiple accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" className="sr-only" onChange={() => form.current?.requestSubmit()} />
      </label>
      <Msg s={state} />
    </form>
  );
}

export function QuestionForm({ members, labels }: { members: { id: string; name: string }[]; labels: { ph: string; all: string; add: string } }) {
  const [state, action] = useActionState(addQuestionAction, {});
  return (
    <form action={action} className="rounded-[18px] bg-ink-2 p-4">
      <textarea name="text" rows={2} required aria-label={labels.ph} placeholder={labels.ph} className="w-full resize-none rounded-xl border border-line bg-ink px-3 py-2.5 text-cream outline-none focus:border-gold" />
      <div className="mt-2 flex gap-2">
        <select name="memberId" aria-label={labels.all} className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-ink px-3 text-cream">
          <option value="">{labels.all}</option>
          {members.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
        </select>
        <GoldButton className="h-11 w-auto rounded-xl px-5 text-sm">{labels.add}</GoldButton>
      </div>
      <Msg s={state} />
    </form>
  );
}

export function InviteButton({ username, memberId, label, copyLabel }: { username?: string; memberId?: string; label: string; copyLabel: string }) {
  const [state, action] = useActionState(inviteAction, {});
  const [copied, setCopied] = useState(false);
  return (
    <form action={action} className="shrink-0">
      {username && <input type="hidden" name="username" value={username} />}
      {memberId && <input type="hidden" name="memberId" value={memberId} />}
      {state.link ? (
        <button type="button" onClick={async () => { try { if (navigator.share) await navigator.share({ title: "Team Katryn", url: state.link }); else await navigator.clipboard.writeText(state.link!); setCopied(true); } catch {} }} className="min-h-[36px] rounded-full bg-gold px-3 text-xs font-extrabold text-ink">
          {copied ? "✓" : copyLabel}
        </button>
      ) : (
        <button className="min-h-[36px] rounded-full border border-line px-3 text-xs font-bold text-cream">{label}</button>
      )}
    </form>
  );
}

export function CopyButton({ text, label = "Copia" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {}
      }}
      className="inline-flex min-h-[32px] items-center rounded-full border border-line px-3 text-xs font-bold hover:border-gold hover:text-gold"
    >
      {done ? "Copiato ✓" : label}
    </button>
  );
}
