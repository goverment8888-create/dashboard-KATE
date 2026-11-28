import "server-only";
import { hashPin } from "./pin";
import type { State } from "./types";

interface Backend {
  readonly kind: "blob" | "memory";
  load(): Promise<State | null>;
  save(s: State): Promise<void>;
  putFile(id: string, data: ArrayBuffer, type: string): Promise<void>;
  getFile(id: string): Promise<{ data: ArrayBuffer; type: string } | null>;
}

const seed = (): State => ({
  v: 1,
  members: [{ id: "katryn", name: "Katryn", role: "superadmin", mwrUsername: null, pinHash: hashPin("katryn", process.env.KATRYN_PIN || "2201"), active: true, lang: "it", createdAt: new Date().toISOString() }],
  invites: [],
  reports: [],
  questions: [],
  answers: [],
  files: [],
  leader: null,
  leaderHistory: [],
  team: [],
  teamSyncedAt: null,
});

class MemoryBackend implements Backend {
  readonly kind = "memory" as const;
  private g = globalThis as unknown as { __tkState?: State; __tkFiles?: Map<string, { data: ArrayBuffer; type: string }> };
  async load() {
    return this.g.__tkState ?? null;
  }
  async save(s: State) {
    this.g.__tkState = s;
  }
  async putFile(id: string, data: ArrayBuffer, type: string) {
    (this.g.__tkFiles ??= new Map()).set(id, { data, type });
  }
  async getFile(id: string) {
    return this.g.__tkFiles?.get(id) ?? null;
  }
}

type BlobLib = typeof import("@vercel/blob");

class BlobBackend implements Backend {
  readonly kind = "blob" as const;
  private token = process.env.BLOB_READ_WRITE_TOKEN!;
  private lib: Promise<BlobLib> = import("@vercel/blob");

  private async read(url: string): Promise<Response> {
    const res = await fetch(url, { headers: { authorization: `Bearer ${this.token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`Blob read ${res.status}`);
    return res;
  }

  private async latest(prefix: string) {
    const { list } = await this.lib;
    let cursor: string | undefined;
    const all: { pathname: string; url: string; downloadUrl?: string }[] = [];
    do {
      const page = await list({ prefix, cursor, limit: 1000, token: this.token });
      all.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    all.sort((a, b) => a.pathname.localeCompare(b.pathname));
    return all;
  }

  async load() {
    const versions = await this.latest("db/state-");
    const last = versions[versions.length - 1];
    if (!last) return null;
    const res = await this.read(last.downloadUrl || last.url);
    return (await res.json()) as State;
  }

  async save(s: State) {
    const { put, del } = await this.lib;
    const name = `db/state-${String(Date.now()).padStart(15, "0")}.json`;
    await put(name, JSON.stringify(s), { access: "private", addRandomSuffix: false, contentType: "application/json", token: this.token } as Parameters<BlobLib["put"]>[2]);
    const versions = await this.latest("db/state-");
    const old = versions.slice(0, Math.max(0, versions.length - 30)).map((v) => v.url);
    if (old.length) await del(old, { token: this.token }).catch(() => {});
  }

  async putFile(id: string, data: ArrayBuffer, type: string) {
    const { put } = await this.lib;
    await put(`files/${id}`, Buffer.from(data), { access: "private", addRandomSuffix: false, contentType: type || "application/octet-stream", token: this.token } as Parameters<BlobLib["put"]>[2]);
  }

  async getFile(id: string) {
    const [b] = await this.latest(`files/${id}`);
    if (!b) return null;
    const res = await this.read(b.downloadUrl || b.url);
    return { data: await res.arrayBuffer(), type: res.headers.get("content-type") || "application/octet-stream" };
  }
}

let backend: Backend | null = null;
const getBackend = () => (backend ??= process.env.BLOB_READ_WRITE_TOKEN ? new BlobBackend() : new MemoryBackend());

export const storageKind = () => getBackend().kind;

export async function loadState(): Promise<State> {
  const b = getBackend();
  const s = await b.load();
  if (s) return s;
  const fresh = seed();
  await b.save(fresh);
  return fresh;
}

export async function updateState<T>(fn: (s: State) => T | Promise<T>): Promise<T> {
  const s = await loadState();
  const out = await fn(s);
  await getBackend().save(s);
  return out;
}

export const putFile = (id: string, data: ArrayBuffer, type: string) => getBackend().putFile(id, data, type);
export const getFile = (id: string) => getBackend().getFile(id);
