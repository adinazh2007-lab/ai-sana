"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import { useAuth, ApiError } from "@/lib/auth-context";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): string | null {
    if (!EMAIL_RE.test(email)) return "Введите корректный email";
    if (password.length < 8) return "Пароль должен быть не короче 8 символов";
    if (password !== passwordConfirm) return "Пароли не совпадают";
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await register({ email, password, name: name.trim() || undefined });
      router.push("/profile");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось зарегистрироваться");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy">Регистрация</h1>
        <p className="mt-2 text-navy/70">Создай аккаунт, чтобы сохранять данные и историю поиска.</p>

        <form onSubmit={onSubmit} className="card-soft mt-6 space-y-4 p-6">
          <Field label="Имя (необязательно)">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              autoComplete="name"
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              autoComplete="email"
              required
            />
          </Field>

          <Field label="Пароль">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              autoComplete="new-password"
              required
            />
          </Field>

          <Field label="Повтор пароля">
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="input"
              autoComplete="new-password"
              required
            />
          </Field>

          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-full bg-blue px-5 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Создаём аккаунт..." : "Зарегистрироваться"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-navy/70">
          Уже есть аккаунт?{" "}
          <Link href="/login" className="font-semibold text-blue hover:underline">
            Войти
          </Link>
        </p>
      </main>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-navy">{label}</span>
      {children}
    </label>
  );
}
