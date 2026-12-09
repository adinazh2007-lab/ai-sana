// Имя httpOnly-куки с JWT и её опции - общие для /api/auth/* route handler'ов
// и прокси /api/[...path], чтобы токен нигде не был доступен скрипту страницы.
export const AUTH_COOKIE = "token";

// 7 дней - совпадает со значением JWT_EXPIRES_HOURS по умолчанию (168ч) на сервере.
export const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function authCookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAge ?? AUTH_COOKIE_MAX_AGE_SECONDS,
  };
}
