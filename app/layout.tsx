import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { getLang, getTheme } from "@/lib/auth";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const light = (await getTheme()) === "light";
  return { ...metadata, appleWebApp: { capable: true, title: "Team Katryn", statusBarStyle: light ? "default" : "black-translucent" } };
}

const metadata: Metadata = {
  title: "Team Katryn",
  description: "MWR Life · Team Katryn",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Team Katryn", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/brand/favicon-32.png", type: "image/png", sizes: "32x32" }], apple: "/brand/apple-touch-icon.png" },
};

export async function generateViewport(): Promise<Viewport> {
  const light = (await getTheme()) === "light";
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: light ? "#f2f4f7" : "#0e1a24" };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  return (
    <html lang={lang} data-theme={theme} className={manrope.className}>
      <body className="antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
