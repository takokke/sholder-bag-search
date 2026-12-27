import type { Metadata, Viewport } from "next";
import { Mochiy_Pop_One, Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";

const display = Mochiy_Pop_One({ weight: "400", preload: false, variable: "--font-display" });
const body = Zen_Maru_Gothic({ weight: ["500", "700"], preload: false, variable: "--font-body" });

export const metadata: Metadata = {
  title: "ぜんぶ入るかわいい革バッグ｜レザーショルダー横断検索",
  description:
    "楽天市場とYahoo!ショッピングから、可愛くて大容量のレザーショルダーバッグだけを探せます。",
};

export const viewport: Viewport = { themeColor: "#f4c9d3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
