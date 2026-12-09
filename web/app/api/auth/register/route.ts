import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authCookieOptions } from "@/lib/auth-cookie";

function backendBase(): string {
  return process.env.API_INTERNAL_URL ?? "http://localhost:8080";
}

// Регистрация: как и логин, пароль идёт только в этот запрос, JWT сразу
// сохраняется в httpOnly-куку.
export async function POST(req: NextRequest) {
  const body = await req.text();
  const upstream = await fetch(`${backendBase()}/api/auth/register`, {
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

  const res = NextResponse.json({ email: data.email }, { status: upstream.status });
  res.cookies.set(AUTH_COOKIE, data.token, authCookieOptions());
  return res;
}
