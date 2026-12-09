import { NextRequest } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth-cookie";

// Next.js запекает значение async rewrites() в next.config.ts на этапе сборки,
// поэтому в Docker-образе (где API_INTERNAL_URL известен только во время запуска
// контейнера) rewrites не подходят. Route handler читает переменную окружения
// заново при каждом запросе - корректно работает и в dev, и в docker compose.
// Поддерживает стриминг тела ответа (нужно для SSE в /api/chat).

function backendBase(): string {
  return process.env.API_INTERNAL_URL ?? "http://localhost:8080";
}

async function proxy(req: NextRequest, path: string[]): Promise<Response> {
  const search = req.nextUrl.search;
  const targetUrl = `${backendBase()}/api/${path.join("/")}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  const authorization = req.headers.get("authorization");
  if (contentType) headers.set("content-type", contentType);
  if (authorization) {
    headers.set("authorization", authorization);
  } else {
    // Токен лежит в httpOnly-куке (недоступна скрипту страницы) - сюда он
    // попадает только на сервере Next.js, который и проксирует запрос дальше.
    const token = req.cookies.get(AUTH_COOKIE)?.value;
    if (token) headers.set("authorization", `Bearer ${token}`);
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers,
    body: hasBody ? await req.arrayBuffer() : undefined,
    // @ts-expect-error - duplex требуется Node fetch при наличии потокового тела
    duplex: hasBody ? "half" : undefined,
    cache: "no-store",
  });

  // Эти заголовки пересчитывает сам Node при стриминге ответа (важно для SSE
  // в /api/chat) - переносить значения от апстрима нельзя, иначе тело не дойдёт.
  const responseHeaders = new Headers(upstream.headers);
  for (const h of ["content-length", "content-encoding", "transfer-encoding", "connection"]) {
    responseHeaders.delete(h);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type Params = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Params) {
  const { path } = await params;
  return proxy(req, path);
}

export async function POST(req: NextRequest, { params }: Params) {
  const { path } = await params;
  return proxy(req, path);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { path } = await params;
  return proxy(req, path);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { path } = await params;
  return proxy(req, path);
}
