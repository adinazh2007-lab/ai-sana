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
import type { Country, VisaResponse } from "@/lib/types";

const PROGRESS_KEY_PREFIX = "visa-progress:";

export default function VisaPage() {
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
      <VisaPageContent />
    </Suspense>
  );
}

function VisaPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [countries, setCountries] = useState<Country[]>([]);
  const countrySlug = searchParams.get("country");

  const [visa, setVisa] = useState<VisaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.countries("study").then((list) => {
      setCountries(list);
      if (!countrySlug && list[0]) {
        router.replace(`/study/visa?country=${list[0].slug}`);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!countrySlug) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countrySlug]);

  useEffect(() => {
    if (!countrySlug) return;
    if (user) {
      api
        .checklistProgress("visa", countrySlug)
        .then((keys) => setDone(new Set(keys)))
        .catch(() => setDone(new Set()));
    } else {
      const raw = localStorage.getItem(`${PROGRESS_KEY_PREFIX}${countrySlug}`);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(new Set(raw ? (JSON.parse(raw) as string[]) : []));
    }
  }, [countrySlug, user]);

  function load() {
    if (!countrySlug) return;
    setLoading(true);
    setError(null);
    api
      .visa(countrySlug)
      .then(setVisa)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось загрузить данные по визе"))
      .finally(() => setLoading(false));
  }

  function toggleDone(key: string) {
    if (!countrySlug) return;
    const next = new Set(done);
    const nowDone = !next.has(key);
    if (nowDone) next.add(key);
    else next.delete(key);
    setDone(next);

    if (user) {
      api.updateChecklistProgress("visa", countrySlug, key, nowDone).catch(() => void 0);
    } else {
      localStorage.setItem(`${PROGRESS_KEY_PREFIX}${countrySlug}`, JSON.stringify([...next]));
    }
  }

  const docs = visa?.documents ?? [];
  const progress = docs.length > 0 ? Math.round(([...done].filter((k) => docs.some((d) => d.document.key === k)).length / docs.length) * 100) : 0;

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Виза и документы</h1>
        <p className="mt-2 text-navy/70">Тип визы, сроки, пошаговая инструкция и чек-лист документов по стране.</p>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Выбор страны">
          {countries.map((c) => (
            <Chip
              key={c.slug}
              label={c.name}
              selected={countrySlug === c.slug}
              onToggle={() => router.push(`/study/visa?country=${c.slug}`)}
              role="button"
              tone="blue"
            />
          ))}
        </div>

        {error && <div className="mt-6"><AiError message={error} onRetry={load} /></div>}
        {!error && loading && (
          <div className="mt-6 space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}

        {!error && !loading && visa && (
          <>
            <section className="card-soft mt-6 p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-navy">Коротко</h2>
                {visa.isDemoData && <DemoBadge />}
              </div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Тип визы" value={visa.visa.visaType} />
                <Field label="Куда подавать" value={visa.visa.whereToApply} />
                <Field label="Срок рассмотрения" value={visa.visa.processingTime} />
                <Field label="Подавать за" value={`${visa.visa.applyMonthsBefore} мес. до старта`} />
                {visa.visa.feeUsd != null && <Field label="Сбор" value={`~${visa.visa.feeUsd} USD`} />}
                {visa.visa.financialProofUsd != null && (
                  <Field label="Подтверждение средств" value={`~${visa.visa.financialProofUsd} USD/год`} />
                )}
              </dl>
              {visa.visa.notes && <p className="mt-4 text-sm text-navy/70">{visa.visa.notes}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={visa.visa.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] rounded-full bg-blue px-5 text-sm font-bold text-white hover:opacity-90 flex items-center"
                >
                  Официальный сайт
                </a>
                <p className="text-xs text-navy/50 max-w-sm">
                  Демо-данные. Требования и суммы меняются - проверяйте перед подачей на официальном сайте.
                </p>
              </div>
            </section>

            <section className="card-soft mt-6 p-6">
              <h2 className="font-heading text-xl font-bold text-navy">Пошаговая инструкция</h2>
              <ol className="mt-4 space-y-4">
                {visa.steps.map((s) => (
                  <li key={s.id} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue/10 text-sm font-bold text-blue">
                      {s.order}
                    </span>
                    <div>
                      <p className="font-semibold text-navy">{s.title}</p>
                      <p className="text-sm text-navy/70">{s.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold text-navy">Чек-лист документов на визу</h2>
                <p className="text-sm font-bold text-blue">{progress}%</p>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
                <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${progress}%` }} />
              </div>
              <ul className="mt-4 space-y-3">
                {docs.map(({ document, link }) => (
                  <li key={document.key} className="card-soft flex gap-3 p-4">
                    <input
                      type="checkbox"
                      checked={done.has(document.key)}
                      onChange={() => toggleDone(document.key)}
                      aria-label={`Отметить готовым: ${document.title}`}
                      className="mt-1 h-5 w-5 min-h-[20px] min-w-[20px] accent-blue"
                    />
                    <div>
                      <p className={`font-semibold ${done.has(document.key) ? "text-navy/40 line-through" : "text-navy"}`}>
                        {document.title} {!link.required && <span className="ml-1 text-xs font-normal text-navy/50">(опционально)</span>}
                      </p>
                      <p className="text-sm text-navy/70">{document.description}</p>
                      <p className="mt-1 text-xs text-navy/50">{document.howToGet}</p>
                      {link.note && <p className="mt-1 text-xs font-semibold text-orange">{link.note}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-navy/70">
                Нужен полный список под твой профиль (включая поступление и стипендии)?{" "}
                <Link href={`/study/documents?country=${countrySlug}`} className="font-semibold text-blue hover:underline">
                  Открыть персональный чек-лист документов
                </Link>
                .
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-navy/50">{label}</dt>
      <dd className="font-semibold text-navy">{value}</dd>
    </div>
  );
}
