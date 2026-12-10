"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";
import Skeleton from "@/components/Skeleton";
import { AiError, DemoBadge } from "@/components/AiNotice";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import type { ChecklistItem, Country, DocumentCategory } from "@/lib/types";

const CATEGORY_LABEL: Record<DocumentCategory, string> = {
  admission: "Поступление",
  visa: "Виза",
  scholarship: "Стипендия",
};

export default function DocumentsPage() {
  return (
    <Suspense
      fallback={
        <>
          <SkyBackground mode="study" />
          <Header />
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
            <Skeleton className="h-40 w-full" />
          </main>
        </>
      }
    >
      <DocumentsPageContent />
    </Suspense>
  );
}

function DocumentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [countries, setCountries] = useState<Country[]>([]);
  const countrySlug = searchParams.get("country");

  const [items, setItems] = useState<ChecklistItem[] | null>(null);
  const [isDemoData, setIsDemoData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.countries("study").then((list) => {
      setCountries(list);
      if (!countrySlug && list[0]) {
        router.replace(`/study/documents?country=${list[0].slug}`);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!countrySlug) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countrySlug, user]);

  useEffect(() => {
    if (!countrySlug || !user) return;
    api
      .checklistProgress("admission", countrySlug)
      .then((keys) => setDone(new Set(keys)))
      .catch(() => setDone(new Set()));
  }, [countrySlug, user]);

  function load() {
    if (!countrySlug) return;
    setLoading(true);
    setError(null);
    api
      .documentsChecklist({
        country: countrySlug,
        ielts: user?.ielts ?? undefined,
        targetField: user?.targetField ?? undefined,
      })
      .then((res) => {
        setItems(res.items);
        setIsDemoData(res.isDemoData);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось загрузить список документов"))
      .finally(() => setLoading(false));
  }

  function toggleDone(key: string) {
    if (!countrySlug || !user) return;
    const next = new Set(done);
    const nowDone = !next.has(key);
    if (nowDone) next.add(key);
    else next.delete(key);
    setDone(next);
    api.updateChecklistProgress("admission", countrySlug, key, nowDone).catch(() => void 0);
  }

  const groups: DocumentCategory[] = ["admission", "scholarship", "visa"];

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Документы</h1>
        <p className="mt-2 text-navy/70">
          Персональный список документов - учитывает твой IELTS и направление, если ты их указал в профиле.
        </p>
        {!user && (
          <p className="mt-2 text-sm text-navy/60">
            <Link href="/login" className="font-semibold text-blue hover:underline">Войди</Link>, чтобы список учитывал твой профиль и сохранял прогресс.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Выбор страны">
          {countries.map((c) => (
            <Chip
              key={c.slug}
              label={c.name}
              selected={countrySlug === c.slug}
              onToggle={() => router.push(`/study/documents?country=${c.slug}`)}
              role="button"
              tone="blue"
            />
          ))}
        </div>

        {error && <div className="mt-6"><AiError message={error} onRetry={load} /></div>}
        {!error && loading && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        )}

        {!error && !loading && items && (
          <>
            {isDemoData && <div className="mt-4"><DemoBadge /></div>}
            {groups.map((category) => {
              const groupItems = items.filter((i) => i.category === category);
              if (groupItems.length === 0) return null;
              return (
                <section key={category} className="mt-6">
                  <h2 className="font-heading text-xl font-bold text-navy">{CATEGORY_LABEL[category]}</h2>
                  <ul className="mt-3 space-y-3">
                    {groupItems.map((item) => (
                      <li key={item.key} className="card-soft p-4">
                        <div className="flex items-start gap-3">
                          {user && (
                            <input
                              type="checkbox"
                              checked={done.has(item.key)}
                              onChange={() => toggleDone(item.key)}
                              aria-label={`Отметить готовым: ${item.title}`}
                              className="mt-1 h-5 w-5 min-h-[20px] min-w-[20px] accent-blue"
                            />
                          )}
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className={`font-semibold ${user && done.has(item.key) ? "text-navy/40 line-through" : "text-navy"}`}>
                                {item.title}
                              </p>
                              {!item.required && (
                                <span className="rounded-full bg-navy/5 px-2 py-0.5 text-xs text-navy/60">рекомендуется</span>
                              )}
                              <span className="rounded-full bg-blue/10 px-2 py-0.5 text-xs font-bold text-blue">
                                за {item.suggestedMonth} мес. до старта
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-navy/70">{item.description}</p>
                            <p className="mt-1 text-xs text-navy/50">{item.howToGet}</p>
                            {item.note && <p className="mt-1 text-xs font-semibold text-orange">{item.note}</p>}
                            {item.guideSlug && (
                              <Link
                                href={`/study/guides/${item.guideSlug}`}
                                className="mt-2 inline-block text-sm font-semibold text-blue hover:underline"
                              >
                                Открыть гайд →
                              </Link>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            <div className="mt-8">
              <Link
                href="/study/plan"
                className="min-h-[44px] rounded-full bg-blue px-5 text-sm font-bold text-white hover:opacity-90 inline-flex items-center"
              >
                Смотреть в плане подготовки
              </Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
