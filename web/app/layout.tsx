import type { Metadata } from "next";
import { Outfit, Manrope } from "next/font/google";
import "./globals.css";

// У Outfit и Manrope нет кириллического подмножества в Google Fonts,
// поэтому для русского текста браузер переходит на системный sans-serif
// (указан как fallback в globals.css), а латиница и цифры используют эти шрифты.
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AI Travel & Study Advisor",
  description:
    "AI Sana: подбор страны и университета для учёбы, подбор направления для путешествия, с помощью ИИ.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${outfit.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="relative isolate min-h-full flex flex-col bg-bg text-ink">{children}</body>
    </html>
  );
}
