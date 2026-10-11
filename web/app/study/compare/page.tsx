"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";
import { AiError, AiWarning, DemoBadge, SourceBadge } from "@/components/AiNotice";
import Skeleton from "@/components/Skeleton";
import { api, ApiError } from "@/lib/api";
import type { CompareResponse, Country } from "@/lib/types";

export default function ComparePage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.countries("study").then((list) => {
      setCountries(list);
      setSelected(list.slice(0, 2).map((c) => c.slug));
    });
  }, []);

  function toggle(slug: string) {
    setSelected((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  function runCompare() {
    if (selected.length < 2) {
      setError("Выберите хотя бы две страны");
      return;
    }
    setLoading(true);
    setError(null);
    api
      .studyCompare(selected)
      .then(setResult)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось сравнить страны"))
      .finally(() => setLoading(false));
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Сравнение стран</h1>
        <p className="mt-2 max-w-2xl text-navy/70">Выбери 2-3 страны, таблица построена по данным базы, вывод добавляет ИИ.</p>

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Выбор стран для сравнения">
          {countries.map((c) => (
            <Chip key={c.slug} label={c.name} selected={selected.includes(c.slug)} onToggle={() => toggle(c.slug)} tone="blue" />
          ))}
        </div>

        <button
          type="button"
          onClick={runCompare}
          className="mt-5 min-h-[44px] rounded-full bg-blue px-6 text-sm font-bold text-white hover:opacity-90"
        >
          Сравнить
        </button>

        {error && <div className="mt-6"><AiError message={error} onRetry={runCompare} /></div>}
        {loading && (
          <div className="mt-6 space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}

        {!loading && result && (
          <div className="mt-6 space-y-6">
            <div className="card-soft overflow-x-auto p-4">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr>
                    <th className="p-2 text-navy/60">Критерий</th>
                    {result.countries.map((c) => (
                      <th key={c.slug} className="p-2 font-heading text-navy">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.label} className="border-t border-navy/10">
                      <td className="p-2 font-semibold text-navy/70">{row.label}</td>
                      {row.values.map((v, idx) => (
                        <td key={idx} className="p-2 text-navy">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card-soft p-5">
              <h2 className="font-heading font-bold text-navy">Вывод ИИ</h2>
              <p className="mt-2 text-navy/80">{result.aiSummary}</p>
              <SourceBadge />
              <AiWarning />
              {result.isDemoData && <div className="mt-2"><DemoBadge /></div>}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
