"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const STUDY_LINKS = [
  { href: "/study", label: "Подбор и шансы" },
  { href: "/study/catalog", label: "Университеты" },
  { href: "/study/compare", label: "Сравнение" },
];

const TRAVEL_LINKS = [{ href: "/travel", label: "Подбор поездки" }];

export default function Header() {
  const pathname = usePathname();
  const mode: "study" | "travel" | null = pathname?.startsWith("/study")
    ? "study"
    : pathname?.startsWith("/travel")
      ? "travel"
      : null;

  const links = mode === "travel" ? TRAVEL_LINKS : mode === "study" ? STUDY_LINKS : [];
  const accent = mode === "travel" ? "text-teal-dark" : "text-blue";

  return (
    <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-[14px] text-white"
            style={{
              background:
                mode === "travel"
                  ? "linear-gradient(135deg,#12A89A,#FF8A3D)"
                  : "linear-gradient(135deg,#1565D8,#0B2A4A)",
            }}
          >
            AI
          </span>
          <span className="hidden sm:inline">AI Travel &amp; Study Advisor</span>
        </Link>

        {links.length > 0 && (
          <nav className="hidden items-center gap-1 rounded-full bg-navy/5 p-1 md:flex">
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? `bg-white shadow-sm ${accent}`
                      : "text-navy/60 hover:text-navy"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1 rounded-full border border-navy/10 bg-white p-1 text-sm font-semibold">
          <Link
            href="/study"
            className={`rounded-full px-3 py-1.5 transition-colors ${
              mode === "study" ? "bg-blue text-white" : "text-navy/60 hover:text-navy"
            }`}
          >
            Учёба
          </Link>
          <Link
            href="/travel"
            className={`rounded-full px-3 py-1.5 transition-colors ${
              mode === "travel" ? "bg-teal-dark text-white" : "text-navy/60 hover:text-navy"
            }`}
          >
            Путешествия
          </Link>
        </div>
      </div>
    </header>
  );
}
