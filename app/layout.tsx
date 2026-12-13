import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "uyum · CV ve ilan uyum analizi",
  description:
    "CV'nizi bir iş ilanıyla karşılaştırın: uyum puanı, eksik beceriler ve dürüst öneriler. İşverenler için adsız, gerekçeli aday sıralaması. CV'ler saklanmaz.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
