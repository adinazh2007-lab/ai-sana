"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import { useAuth, ApiError } from "@/lib/auth-context";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setError("Введите корректный email");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      router.push("/profile");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 401
            ? "Неверный email или пароль"
            : err.message
          : "Не удалось войти",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy">Вход</h1>
        <p className="mt-2 text-navy/70">Войди, чтобы сохранять данные и видеть историю поиска.</p>

        <form onSubmit={onSubmit} className="card-soft mt-6 space-y-4 p-6">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              autoComplete="email"
              required
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">Пароль</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-full bg-blue px-5 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Входим..." : "Войти"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-navy/70">
          Нет аккаунта?{" "}
          <Link href="/register" className="font-semibold text-blue hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </main>
    </>
  );
}
