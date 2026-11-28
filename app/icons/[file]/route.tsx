import { ImageResponse } from "next/og";

const SIZES: Record<string, { size: number; maskable: boolean }> = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "icon-maskable-512.png": { size: 512, maskable: true },
  "apple-touch-icon.png": { size: 180, maskable: true },
};

const shield = (s: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512"><path d="M256 92l112 40v88c0 92-48 158-112 196-64-38-112-104-112-196v-88z" fill="#d9b56a"/><path d="M256 120l88 31v69c0 74-37 128-88 160-51-32-88-86-88-160v-69z" fill="#15232f"/><path d="M256 168l14 40h42l-34 25 13 41-35-25-35 25 13-41-34-25h42z" fill="#d9b56a"/></svg>`
  )}`;

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const cfg = SIZES[file];
  if (!cfg) return new Response("Not found", { status: 404 });
  const { size, maskable } = cfg;
  const inner = Math.round(size * (maskable ? 0.62 : 0.78));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0e1a24", borderRadius: maskable ? 0 : size * 0.21 }}>
        <img src={shield(inner)} width={inner} height={inner} alt="" />
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } }
  );
}
