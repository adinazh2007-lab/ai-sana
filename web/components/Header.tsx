"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import ThemeToggle from "@/components/ThemeToggle";

const STUDY_LINKS = [
  { href: "/study", label: "Подбор и шансы" },
  { href: "/study/plan", label: "План подготовки" },
  { href: "/study/catalog", label: "Университеты" },
  { href: "/study/compare", label: "Сравнение" },
  { href: "/study/visa", label: "Виза и документы" },
  { href: "/study/guides", label: "Гайды" },
];

const TRAVEL_LINKS = [{ href: "/travel", label: "Подбор поездки" }];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const mode: "study" | "travel" | null = pathname?.startsWith("/study")
    ? "study"
    : pathname?.startsWith("/travel")
      ? "travel"
      : null;

  const links = mode === "travel" ? TRAVEL_LINKS : mode === "study" ? STUDY_LINKS : [];
  const accent = mode === "travel" ? "text-teal-dark" : "text-blue";

  // Закрываем мобильное меню при переходе на другую страницу.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-(--color-surface)/60 bg-(--color-surface)/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <Image
            src="/logo.png"
            alt="AI Sana"
            width={60}
            height={60}
            className="h-10 w-10 rounded-[12px] sm:h-[60px] sm:w-[60px] sm:rounded-[14px]"
            priority
          />
          <span className="hidden sm:inline">AI Travel &amp; Study Advisor</span>
        </Link>

        {/* Переключатель режима и авторизация - полная версия, от sm и шире */}
        <div className="hidden items-center gap-3 sm:flex">
          <div className="flex items-center gap-1 rounded-full border border-navy/10 bg-(--color-surface) p-1 text-sm font-semibold">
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

          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <ThemeToggle />
            {loading ? (
              <div className="h-9 w-9 rounded-full bg-navy/5" aria-hidden />
            ) : user ? (
              <>
                <Link
                  href="/profile"
                  className="max-w-[140px] truncate rounded-full px-3 py-1.5 text-navy/70 hover:text-navy"
                >
                  {user.name || user.email}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[36px] rounded-full bg-(--color-surface) px-3 py-1.5 text-navy shadow-sm hover:bg-navy/5"
                >
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="min-h-[36px] rounded-full px-3 py-1.5 text-navy/70 hover:text-navy"
                >
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="min-h-[36px] rounded-full bg-blue px-3 py-1.5 text-white shadow-sm hover:opacity-90"
                >
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Компактная версия для телефонов: режим + тема + кнопка меню */}
        <div className="flex items-center gap-1 sm:hidden">
          <div className="flex items-center gap-0.5 rounded-full border border-navy/10 bg-(--color-surface) p-0.5 text-xs font-semibold">
            <Link
              href="/study"
              className={`rounded-full px-2 py-1 transition-colors ${
                mode === "study" ? "bg-blue text-white" : "text-navy/60 hover:text-navy"
              }`}
            >
              Учёба
            </Link>
            <Link
              href="/travel"
              className={`rounded-full px-2 py-1 transition-colors ${
                mode === "travel" ? "bg-teal-dark text-white" : "text-navy/60 hover:text-navy"
              }`}
            >
              Путешествия
            </Link>
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--color-surface) text-navy shadow-sm"
          >
            {menuOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {links.length > 0 && (
        <nav className="hidden border-t border-navy/5 md:block">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5 scrollbar-thin sm:px-6">
            {links.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                    active
                      ? `bg-navy/5 ${accent}`
                      : "text-navy/60 hover:text-navy"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {menuOpen && (
        <div className="border-t border-navy/10 bg-(--color-surface) px-4 py-3 sm:hidden">
          {links.length > 0 && (
            <nav className="flex flex-col gap-1">
              {links.map((l) => {
                const active = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                      active ? `bg-navy/5 ${accent}` : "text-navy/70 hover:bg-navy/5"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className={`flex items-center gap-2 ${links.length > 0 ? "mt-3 border-t border-navy/10 pt-3" : ""}`}>
            {loading ? null : user ? (
              <>
                <Link
                  href="/profile"
                  className="flex-1 truncate rounded-xl px-3 py-2 text-sm font-semibold text-navy/70 hover:bg-navy/5"
                >
                  {user.name || user.email}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[40px] rounded-full bg-navy/5 px-4 text-sm font-bold text-navy"
                >
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="flex-1 rounded-full px-4 py-2 text-center text-sm font-bold text-navy/70 hover:bg-navy/5"
                >
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="flex-1 rounded-full bg-blue px-4 py-2 text-center text-sm font-bold text-white"
                >
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
