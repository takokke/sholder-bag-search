import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "革ショルダー検索",
  description: "楽天市場とYahoo!ショッピングの、大容量レザーショルダーバッグをまとめて検索。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
