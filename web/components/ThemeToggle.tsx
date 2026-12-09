"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "theme";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
}

/** Переключатель тёмной темы: читает сохранённый выбор, иначе системную настройку. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  // Подхватываем реальное состояние после монтирования (до этого решает
  // инлайн-скрипт в layout.tsx, чтобы не было мигания темы при загрузке).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function toggle() {
    const next = !dark;
    setDark(next);
    applyTheme(next);
    localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"}
      aria-pressed={dark}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--color-surface) text-navy/70 shadow-sm hover:text-navy"
    >
      {dark ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4 4.2 19.8M19.8 4.2l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
          <path d="M21 14.3A8.5 8.5 0 0 1 9.7 3a8.5 8.5 0 1 0 11.3 11.3Z" />
        </svg>
      )}
    </button>
  );
}
