"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";
import { DemoBadge, AiError } from "@/components/AiNotice";
import { SkeletonCardRow } from "@/components/Skeleton";
import { api, ApiError } from "@/lib/api";
import type { Country, Scholarship, University } from "@/lib/types";

export default function StudyCatalogPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [countrySlug, setCountrySlug] = useState<string | null>(null);
  const [englishOnly, setEnglishOnly] = useState(false);

  const [universities, setUniversities] = useState<University[] | null>(null);
  const [scholarships, setScholarships] = useState<Scholarship[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.countries("study").then(setCountries).catch(() => void 0);
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countrySlug, englishOnly]);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      api.universities({ country: countrySlug ?? undefined, english: englishOnly ? true : undefined }),
      api.scholarships({ country: countrySlug ?? undefined, english: englishOnly ? true : undefined }),
    ])
      .then(([u, s]) => {
        setUniversities(u);
        setScholarships(s);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось загрузить каталог"))
      .finally(() => setLoading(false));
  }

  const isDemo = [...(universities ?? []), ...(scholarships ?? [])].some((i) => i.isDemoData);

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Университеты и стипендии</h1>
        <p className="mt-2 max-w-2xl text-navy/70">Данные берутся напрямую из базы проекта, без участия ИИ.</p>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Фильтр по странам">
          <Chip label="Все страны" selected={countrySlug === null} onToggle={() => setCountrySlug(null)} role="button" tone="blue" />
          {countries.map((c) => (
            <Chip key={c.slug} label={c.name} selected={countrySlug === c.slug} onToggle={() => setCountrySlug(c.slug)} role="button" tone="blue" />
          ))}
          <label className="chip border-navy/10 bg-white">
            <input
              type="checkbox"
              checked={englishOnly}
              onChange={(e) => setEnglishOnly(e.target.checked)}
              aria-label="Только программы на английском"
              className="h-4 w-4 accent-blue"
            />
            Только на английском
          </label>
        </div>

        {error && <div className="mt-6"><AiError message={error} onRetry={load} /></div>}

        {!error && loading && <div className="mt-6"><SkeletonCardRow /></div>}

        {!error && !loading && (
          <>
            <section className="mt-8">
              <h2 className="font-heading text-xl font-bold text-navy">Университеты</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {universities?.map((u) => (
                  <div key={u.id} className="card-soft p-5">
                    <h3 className="font-heading font-bold text-navy">{u.name}</h3>
                    <p className="text-sm text-navy/60">{u.city}</p>
                    <dl className="mt-3 space-y-1 text-sm text-navy/70">
                      <div className="flex justify-between">
                        <dt>Стоимость</dt>
                        <dd className="font-semibold">{u.tuitionUsdPerYear === 0 ? "бесплатно" : `${u.tuitionUsdPerYear} USD/год`}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>Мин. GPA</dt>
                        <dd className="font-semibold">{u.minGpa.toFixed(1)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>Мин. IELTS</dt>
                        <dd className="font-semibold">{u.minIelts.toFixed(1)}</dd>
                      </div>
                    </dl>
                    {u.englishPrograms && (
                      <span className="mt-3 inline-block rounded-full bg-blue/10 px-2.5 py-1 text-xs font-bold text-blue">
                        Английский язык
                      </span>
                    )}
                  </div>
                ))}
                {universities?.length === 0 && <p className="text-navy/60">Ничего не найдено.</p>}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="font-heading text-xl font-bold text-navy">Стипендии</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {scholarships?.map((s) => (
                  <div key={s.id} className="card-soft p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading font-bold text-navy">{s.name}</h3>
                      <span className="rounded-full bg-teal-dark/10 px-2.5 py-1 text-xs font-bold text-teal-dark">
                        {s.coveragePercent}%
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-navy/70">{s.description}</p>
                    {s.deadline && <p className="mt-2 text-xs text-navy/50">Дедлайн: {s.deadline}</p>}
                  </div>
                ))}
                {scholarships?.length === 0 && <p className="text-navy/60">Ничего не найдено.</p>}
              </div>
            </section>

            <div className="mt-6">{isDemo && <DemoBadge />}</div>
          </>
        )}
      </main>
    </>
  );
}
