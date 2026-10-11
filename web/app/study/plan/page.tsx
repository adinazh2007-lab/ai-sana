"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";
import Slider from "@/components/Slider";
import { AiError, AiWarning, DemoBadge, SourceBadge } from "@/components/AiNotice";
import Skeleton from "@/components/Skeleton";
import { api, ApiError } from "@/lib/api";
import type { Country, PlanItem, PlanResponse } from "@/lib/types";

export default function PlanPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [countrySlug, setCountrySlug] = useState<string | null>(null);
  const [gpa, setGpa] = useState(3.5);
  const [ielts, setIelts] = useState(6.5);
  const [budget, setBudget] = useState(600);

  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.countries("study").then((list) => {
      setCountries(list);
      setCountrySlug(list[0]?.slug ?? null);
    });
  }, []);

  function buildPlan() {
    if (!countrySlug) return;
    setLoading(true);
    setError(null);
    api
      .studyPlan(countrySlug, { gpa, ielts, budgetUsd: budget, field: "общее направление" })
      .then((res) => {
        setPlan(res);
        setItems(res.items);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось составить план"))
      .finally(() => setLoading(false));
  }

  function toggleItem(id: string) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  }

  const done = items.filter((i) => i.done).length;
  const progress = items.length > 0 ? Math.round((done / items.length) * 100) : 0;

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">План на 6-12 месяцев</h1>
        <p className="mt-2 text-navy/70">ИИ составит пошаговый план подготовки под выбранную страну.</p>

        <section className="card-soft mt-6 space-y-5 p-6">
          <div>
            <p className="mb-2 text-sm font-semibold text-navy">Страна</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Выбор страны для плана">
              {countries.map((c) => (
                <Chip key={c.slug} label={c.name} selected={countrySlug === c.slug} onToggle={() => setCountrySlug(c.slug)} role="button" tone="blue" />
              ))}
            </div>
          </div>
          <Slider id="plan-gpa" label="GPA" value={gpa} min={0} max={4} step={0.1} onChange={setGpa} tone="blue" />
          <Slider id="plan-ielts" label="IELTS" value={ielts} min={0} max={9} step={0.5} onChange={setIelts} tone="blue" />
          <Slider id="plan-budget" label="Бюджет в месяц" value={budget} min={100} max={2000} step={50} unit=" USD" onChange={setBudget} tone="blue" />

          <button
            type="button"
            onClick={buildPlan}
            className="min-h-[44px] rounded-full bg-blue px-6 text-sm font-bold text-white hover:opacity-90"
          >
            Составить план
          </button>
        </section>

        {error && <div className="mt-6"><AiError message={error} onRetry={buildPlan} /></div>}
        {loading && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!loading && plan && (
          <section className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-navy">Прогресс: {done} из {items.length}</p>
              <p className="text-sm font-bold text-blue">{progress}%</p>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
              <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${progress}%` }} />
            </div>

            <ol className="mt-5 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="card-soft flex gap-3 p-4">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleItem(item.id)}
                    aria-label={`Отметить выполненным: ${item.title}`}
                    className="mt-1 h-5 w-5 min-h-[20px] min-w-[20px] accent-blue"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue/10 px-2 py-0.5 text-xs font-bold text-blue">{item.stage}</span>
                      <span className="text-xs text-navy/50">
                        Месяцы {item.monthFrom}-{item.monthTo}
                      </span>
                    </div>
                    <p className={`mt-1 font-semibold ${item.done ? "text-navy/40 line-through" : "text-navy"}`}>{item.title}</p>
                    <p className="text-sm text-navy/70">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-4">
              <SourceBadge />
              <AiWarning />
              {plan.isDemoData && <div className="mt-2"><DemoBadge /></div>}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
