import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authCookieOptions } from "@/lib/auth-cookie";

function backendBase(): string {
  return process.env.API_INTERNAL_URL ?? "http://localhost:8080";
}

// Логин: пароль уходит только в этот запрос к бэкенду, а полученный JWT
// сохраняется в httpOnly-куку - скрипт страницы его не видит и не может
// случайно залогировать.
export async function POST(req: NextRequest) {
  const body = await req.text();
  const upstream = await fetch(`${backendBase()}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    cache: "no-store",
  });

  const data = await upstream.json().catch(() => null);
  if (!upstream.ok || !data?.token) {
    return NextResponse.json(
      data ?? { error: "internal_error", message: "Ошибка запроса" },
      { status: upstream.status || 500 },
    );
  }

  const res = NextResponse.json({ email: data.email });
  res.cookies.set(AUTH_COOKIE, data.token, authCookieOptions());
  return res;
}
