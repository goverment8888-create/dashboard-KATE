import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getFile, loadState } from "@/lib/store";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const meta = (await loadState()).files.find((f) => f.id === id);
  if (!meta) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (s.role !== "superadmin" && meta.memberId !== s.memberId) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const f = await getFile(id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(f.data, { headers: { "Content-Type": meta.type || f.type, "Content-Disposition": `inline; filename="${encodeURIComponent(meta.name)}"`, "Cache-Control": "private, no-store" } });
}
