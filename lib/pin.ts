import { createHash } from "node:crypto";

export function hashPin(memberId: string, pin: string): string {
  return createHash("sha256").update(`${memberId}:${pin}`).digest("hex");
}
