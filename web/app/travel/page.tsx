"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Slider from "@/components/Slider";
import Chip from "@/components/Chip";
import { AiError, AiWarning, DemoBadge } from "@/components/AiNotice";
import { SkeletonCardRow } from "@/components/Skeleton";
import ChatWidget from "@/components/ChatWidget";
import { api, ApiError } from "@/lib/api";
import type { Country, TravelRecommendResponse } from "@/lib/types";

const SEASONS: { value: "winter" | "spring" | "summer" | "autumn"; label: string }[] = [
  { value: "winter", label: "Зима" },
  { value: "spring", label: "Весна" },
  { value: "summer", label: "Лето" },
  { value: "autumn", label: "Осень" },
];

const INTERESTS: { value: string; label: string }[] = [
  { value: "history", label: "История" },
  { value: "nature", label: "Природа" },
  { value: "city", label: "Города" },
  { value: "food", label: "Еда" },
  { value: "culture", label: "Культура" },
];

export default function TravelPage() {
  const [budget, setBudget] = useState(300);
  const [days, setDays] = useState(7);
  const [season, setSeason] = useState<typeof SEASONS[number]["value"]>("summer");
  const [interests, setInterests] = useState<string[]>(["nature"]);

  const [result, setResult] = useState<TravelRecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [allCountries, setAllCountries] = useState<Country[]>([]);

  useEffect(() => {
    search();
    api.countries("travel").then(setAllCountries).catch(() => void 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleInterest(value: string) {
    setInterests((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  function search() {
    setLoading(true);
    setError(null);
    api
      .travelRecommend({ budgetUsd: budget, days, season, interests })
      .then(setResult)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось подобрать направления"))
      .finally(() => setLoading(false));
  }

  return (
    <>
      <SkyBackground mode="travel" />
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Подбор поездки</h1>
        <p className="mt-2 max-w-2xl text-navy/70">Укажи бюджет, длительность, сезон и интересы - ИИ подберёт топ-3 направления.</p>

        <section className="card-soft mt-6 space-y-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Slider id="travel-budget" label="Бюджет на поездку" value={budget} min={100} max={3000} step={50} unit=" USD" onChange={setBudget} tone="teal" />
            <Slider id="travel-days" label="Длительность" value={days} min={2} max={30} step={1} unit=" дн." onChange={setDays} tone="teal" />
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-navy">Сезон</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Сезон поездки">
              {SEASONS.map((s) => (
                <Chip key={s.value} label={s.label} selected={season === s.value} onToggle={() => setSeason(s.value)} role="button" tone="teal" />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-navy">Интересы</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Интересы">
              {INTERESTS.map((i) => (
                <Chip key={i.value} label={i.label} selected={interests.includes(i.value)} onToggle={() => toggleInterest(i.value)} tone="teal" />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={search}
            className="min-h-[44px] rounded-full bg-teal-dark px-6 text-sm font-bold text-white hover:opacity-90"
          >
            Подобрать направления
          </button>
        </section>

        {error && <div className="mt-6"><AiError message={error} onRetry={search} /></div>}
        {loading && <div className="mt-6"><SkeletonCardRow /></div>}

        {!loading && result && (
          <div className="mt-6">
            <div className="grid gap-4 sm:grid-cols-3">
              {result.items.map((item) => (
                <Link
                  key={item.countrySlug}
                  href={`/travel/country/${item.countrySlug}`}
                  className="card-soft flex flex-col p-5 transition-transform hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading font-bold text-navy">{item.countryName}</h2>
                    <span className="rounded-full bg-teal-dark/10 px-2.5 py-1 text-xs font-bold text-teal-dark">
                      {item.matchPercent}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-navy/70">{item.description}</p>
                  <dl className="mt-3 space-y-1 text-xs text-navy/60">
                    <div className="flex justify-between">
                      <dt>Лучший сезон</dt>
                      <dd className="font-semibold">{seasonLabel(item.bestSeason)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Бюджет в неделю</dt>
                      <dd className="font-semibold">{item.weeklyBudgetUsd} USD</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.topAttractions.map((a) => (
                      <span key={a} className="chip border-orange/30 bg-orange/10 text-xs text-navy">
                        {a}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-3">
              <AiWarning />
              {result.isDemoData && <div className="mt-2"><DemoBadge /></div>}
            </div>
          </div>
        )}

        <section className="mt-10">
          <h2 className="font-heading text-xl font-bold text-navy">Все направления</h2>
          <p className="mt-1 text-sm text-navy/70">
            Подборка выше - это топ-3 под твои фильтры, а здесь - весь список стран в базе.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allCountries.map((c) => (
              <Link
                key={c.slug}
                href={`/travel/country/${c.slug}`}
                className="card-soft flex flex-col p-5 transition-transform hover:-translate-y-1"
              >
                <h3 className="font-heading font-bold text-navy">{c.name}</h3>
                <p className="mt-1 text-xs font-semibold text-navy/50">{c.region}</p>
                <p className="mt-2 text-sm text-navy/70">{c.summary}</p>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-10">
          <ChatWidget tone="teal" suggestions={["А если бюджет $500?", "Куда поехать зимой?", "Куда с детьми?"]} />
        </div>
      </main>
    </>
  );
}

function seasonLabel(value: string): string {
  return SEASONS.find((s) => s.value === value)?.label ?? value;
}
