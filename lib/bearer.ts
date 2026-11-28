import "server-only";
import { timingSafeEqual } from "node:crypto";

export function sameSecret(expected: string | undefined, got: string | null | undefined) {
  if (!expected || !got) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const bearerOk = (req: Request) => sameSecret(process.env.INGEST_TOKEN, (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
