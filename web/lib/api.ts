import type {
  AttractionsResponse,
  BudgetInput,
  BudgetResult,
  ChanceInput,
  ChancesResponse,
  ChecklistResponse,
  CompareResponse,
  Country,
  LetterAnswers,
  LetterCheckResult,
  LetterDraft,
  LoginInput,
  PlanResponse,
  RecommendResponse,
  RegisterInput,
  Scholarship,
  TravelRecommendInput,
  TravelRecommendResponse,
  University,
  UpdateProfileInput,
  UserProfile,
  VisaResponse,
} from "./types";

// Базовый URL API. В браузере запросы идут на относительный путь /api/*,
// который Next.js проксирует на Rust-бэкенд через rewrites (см. next.config.ts).
const BASE = "/api";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Нет соединения с сервером");
  }

  if (!res.ok) {
    let message = `Ошибка запроса (${res.status})`;
    try {
      const body = await res.json();
      if (body?.message) message = body.message;
    } catch {
      // игнорируем ошибки разбора тела ответа
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export const api = {
  countries: (mode?: "study" | "travel") =>
    request<Country[]>(`/countries${mode ? `?mode=${mode}` : ""}`),

  country: (slug: string) => request<Country>(`/countries/${slug}`),

  universities: (params?: { country?: string; english?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.country) q.set("country", params.country);
    if (params?.english !== undefined) q.set("english", String(params.english));
    const qs = q.toString();
    return request<University[]>(`/universities${qs ? `?${qs}` : ""}`);
  },

  scholarships: (params?: { country?: string; english?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.country) q.set("country", params.country);
    if (params?.english !== undefined) q.set("english", String(params.english));
    const qs = q.toString();
    return request<Scholarship[]>(`/scholarships${qs ? `?${qs}` : ""}`);
  },

  attractions: (slug: string, category?: string) =>
    request<AttractionsResponse>(
      `/travel/${slug}/attractions${category ? `?category=${category}` : ""}`,
    ),

  studyChances: (input: ChanceInput) =>
    request<ChancesResponse>(`/study/chances`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  studyRecommend: (input: ChanceInput) =>
    request<RecommendResponse>(`/study/recommend`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  studyPlan: (countrySlug: string, input: ChanceInput) =>
    request<PlanResponse>(`/study/plan`, {
      method: "POST",
      body: JSON.stringify({ countrySlug, ...input }),
    }),

  studyCompare: (countries: string[]) =>
    request<CompareResponse>(`/study/compare`, {
      method: "POST",
      body: JSON.stringify({ countries }),
    }),

  budgetCalc: (input: BudgetInput) =>
    request<BudgetResult>(`/budget/calc`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  travelRecommend: (input: TravelRecommendInput) =>
    request<TravelRecommendResponse>(`/travel/recommend`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  register: (input: RegisterInput) =>
    request<{ email: string }>(`/auth/register`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  login: (input: LoginInput) =>
    request<{ email: string }>(`/auth/login`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  logout: () => request<{ ok: true }>(`/auth/logout`, { method: "POST" }),

  me: () => request<UserProfile>(`/me`),

  updateMe: (input: UpdateProfileInput) =>
    request<UserProfile>(`/me`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  saved: () => request<{ id: string; itemType: string; itemRef: string; createdAt: string }[]>(`/saved`),

  addSaved: (itemType: string, itemRef: string) =>
    request<{ id: string; itemType: string; itemRef: string; createdAt: string }>(`/saved`, {
      method: "POST",
      body: JSON.stringify({ itemType, itemRef }),
    }),

  removeSaved: (itemType: string, itemRef: string) =>
    request<void>(`/saved?itemType=${encodeURIComponent(itemType)}&itemRef=${encodeURIComponent(itemRef)}`, {
      method: "DELETE",
    }),

  history: () =>
    request<{ id: string; queryType: string; queryPayload: unknown; createdAt: string }[]>(`/history`),

  recordHistory: (queryType: string, queryPayload: unknown) =>
    request<void>(`/history`, {
      method: "POST",
      body: JSON.stringify({ queryType, queryPayload }),
    }),

  visa: (countrySlug: string) => request<VisaResponse>(`/visa/${countrySlug}`),

  documentsChecklist: (params: { country: string; ielts?: number; targetField?: string }) => {
    const q = new URLSearchParams();
    q.set("country", params.country);
    if (params.ielts !== undefined) q.set("ielts", String(params.ielts));
    if (params.targetField) q.set("targetField", params.targetField);
    return request<ChecklistResponse>(`/documents/checklist?${q.toString()}`);
  },

  checklistProgress: (type: "visa" | "admission", countrySlug: string) =>
    request<string[]>(`/checklists/${type}/${countrySlug}/progress`),

  updateChecklistProgress: (type: "visa" | "admission", countrySlug: string, itemKey: string, done: boolean) =>
    request<void>(`/checklists/${type}/${countrySlug}/progress`, {
      method: "PUT",
      body: JSON.stringify({ itemKey, done }),
    }),

  letterCheck: (input: { text: string; targetUniversity?: string; targetCountry?: string; language?: "ru" | "en" }) =>
    request<LetterCheckResult>(`/letters/check`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  letterSkeleton: (input: { answers: LetterAnswers; targetUniversity?: string; language?: "ru" | "en" }) =>
    request<{ text: string }>(`/letters/skeleton`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  letterDrafts: () => request<LetterDraft[]>(`/letters`),

  letterDraft: (id: string) => request<LetterDraft>(`/letters/${id}`),

  createLetterDraft: (input: { title: string; targetCountrySlug?: string; targetUniversity?: string; answers?: LetterAnswers; text: string }) =>
    request<LetterDraft>(`/letters`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateLetterDraft: (
    id: string,
    input: Partial<{ title: string; targetCountrySlug: string; targetUniversity: string; answers: LetterAnswers; text: string }>,
  ) =>
    request<LetterDraft>(`/letters/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),

  deleteLetterDraft: (id: string) => request<void>(`/letters/${id}`, { method: "DELETE" }),
};
