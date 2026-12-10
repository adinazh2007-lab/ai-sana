"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Skeleton from "@/components/Skeleton";
import { DemoBadge, AiError } from "@/components/AiNotice";
import { api, ApiError } from "@/lib/api";
import type { BudgetInput, BudgetResult, Country } from "@/lib/types";

const DEFAULT_BUDGET: BudgetInput = { rent: 300, food: 200, transport: 50, tuition: 3000, other: 100 };

export default function StudyCountryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [country, setCountry] = useState<Country | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [budgetInput, setBudgetInput] = useState<BudgetInput>(DEFAULT_BUDGET);
  const [budgetResult, setBudgetResult] = useState<BudgetResult | null>(null);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    const timer = setTimeout(() => {
      api.budgetCalc(budgetInput).then(setBudgetResult).catch(() => void 0);
    }, 300);
    return () => clearTimeout(timer);
  }, [budgetInput]);

  function load() {
    setLoading(true);
    setError(null);
    api
      .country(slug)
      .then(setCountry)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось загрузить страну"))
      .finally(() => setLoading(false));
  }

  function updateField(field: keyof BudgetInput, value: number) {
    setBudgetInput((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {error && <AiError message={error} onRetry={load} />}
        {!error && loading && (
          <div className="space-y-4">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
        {!error && !loading && country && (
          <>
            <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">{country.name}</h1>
            <p className="mt-1 text-navy/60">{country.region}</p>
            <p className="mt-4 max-w-2xl text-navy/80">{country.summary}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip border-navy/10 bg-(--color-surface)">Языки: {country.languages.join(", ")}</span>
              <span className="chip border-navy/10 bg-(--color-surface)">Валюта: {country.currency}</span>
              <span className="chip border-navy/10 bg-(--color-surface)">~{country.avgMonthlyCostUsd} USD/мес</span>
            </div>
            {country.isDemoData && <div className="mt-3"><DemoBadge /></div>}

            <div className="mt-4">
              <Link
                href={`/study/visa?country=${slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue/10 px-4 py-2 text-sm font-semibold text-blue hover:bg-blue/15"
              >
                Виза и документы →
              </Link>
            </div>

            <section className="card-soft mt-8 p-6">
              <h2 className="font-heading text-xl font-bold text-navy">Калькулятор бюджета</h2>
              <p className="mt-1 text-sm text-navy/60">Обучение считается за год, остальное - в месяц.</p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <BudgetField label="Жильё в месяц" value={budgetInput.rent} onChange={(v) => updateField("rent", v)} />
                <BudgetField label="Еда в месяц" value={budgetInput.food} onChange={(v) => updateField("food", v)} />
                <BudgetField label="Транспорт в месяц" value={budgetInput.transport} onChange={(v) => updateField("transport", v)} />
                <BudgetField label="Обучение в год" value={budgetInput.tuition} onChange={(v) => updateField("tuition", v)} max={50000} />
                <BudgetField label="Прочее в месяц" value={budgetInput.other} onChange={(v) => updateField("other", v)} />
              </div>

              {budgetResult && (
                <div className="mt-6 space-y-3">
                  <div className="flex flex-wrap gap-6">
                    <div>
                      <p className="text-xs text-navy/60">В месяц</p>
                      <p className="font-heading text-2xl font-bold text-navy">{budgetResult.monthlyTotal} USD</p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/60">В год</p>
                      <p className="font-heading text-2xl font-bold text-navy">{budgetResult.yearlyTotal} USD</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {budgetResult.breakdown.map((b) => (
                      <div key={b.label}>
                        <div className="flex justify-between text-xs text-navy/70">
                          <span>{b.label}</span>
                          <span>{b.value} USD ({b.percent}%)</span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-navy/10">
                          <div className="h-full rounded-full bg-blue" style={{ width: `${b.percent}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}

function BudgetField({
  label,
  value,
  onChange,
  max = 2000,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-navy">{label}</span>
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 h-11 w-full rounded-[14px] border border-navy/15 bg-(--color-surface) px-3 text-navy outline-none focus:border-blue"
      />
    </label>
  );
}
