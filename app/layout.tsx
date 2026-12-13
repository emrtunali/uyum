import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "uyum",
  description:
    "İlanı şart şart okur, her şartı CV'nde kanıtıyla arar. Ne var, ne eksik, en hızlı neyi kapatabilirsin. CV'n saklanmaz.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${schibsted.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
