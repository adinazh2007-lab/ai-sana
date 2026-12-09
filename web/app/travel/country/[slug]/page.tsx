"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";
import Skeleton, { SkeletonCardRow } from "@/components/Skeleton";
import { AiError, AiWarning, DemoBadge, SourceBadge } from "@/components/AiNotice";
import { api, ApiError } from "@/lib/api";
import type { AttractionCategory, AttractionsResponse, Country } from "@/lib/types";

const CATEGORIES: { value: AttractionCategory; label: string }[] = [
  { value: "history", label: "История" },
  { value: "nature", label: "Природа" },
  { value: "city", label: "Города" },
  { value: "food", label: "Еда" },
  { value: "culture", label: "Культура" },
];

export default function TravelCountryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [country, setCountry] = useState<Country | null>(null);
  const [attractions, setAttractions] = useState<AttractionsResponse | null>(null);
  const [category, setCategory] = useState<AttractionCategory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.country(slug).catch(() => null).then(setCountry);
  }, [slug]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, category]);

  function load() {
    setLoading(true);
    setError(null);
    api
      .attractions(slug, category ?? undefined)
      .then(setAttractions)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Не удалось загрузить достопримечательности"))
      .finally(() => setLoading(false));
  }

  return (
    <>
      <SkyBackground mode="travel" />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {country && (
          <>
            <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">{country.name}</h1>
            <p className="mt-1 text-navy/60">{country.region}</p>
            <p className="mt-4 max-w-2xl text-navy/80">{country.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip border-navy/10 bg-(--color-surface)">Языки: {country.languages.join(", ")}</span>
              <span className="chip border-navy/10 bg-(--color-surface)">Валюта: {country.currency}</span>
              {country.bestSeason && <span className="chip border-orange/30 bg-orange/10">Лучший сезон: {country.bestSeason}</span>}
            </div>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Категории достопримечательностей">
          <Chip label="Все" selected={category === null} onToggle={() => setCategory(null)} role="button" tone="teal" />
          {CATEGORIES.map((c) => (
            <Chip key={c.value} label={c.label} selected={category === c.value} onToggle={() => setCategory(c.value)} role="button" tone="teal" />
          ))}
        </div>

        {error && <div className="mt-6"><AiError message={error} onRetry={load} /></div>}
        {loading && <div className="mt-6"><SkeletonCardRow /></div>}

        {!loading && attractions && (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {attractions.items.map((a) => (
                <div key={a.id} className="card-soft p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading font-bold text-navy">{a.name}</h3>
                    <span className="rounded-full bg-teal-dark/10 px-2 py-0.5 text-xs font-bold text-teal-dark">
                      {CATEGORIES.find((c) => c.value === a.category)?.label ?? a.category}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-navy/70">{a.description}</p>
                </div>
              ))}
              {attractions.items.length === 0 && <p className="text-navy/60">Ничего не найдено.</p>}
            </div>

            <section className="card-soft mt-6 p-5">
              <h2 className="font-heading font-bold text-navy">Идея маршрута</h2>
              <p className="mt-2 text-navy/80">{attractions.routeIdea}</p>
              <SourceBadge />
              <AiWarning />
              {attractions.isDemoData && <div className="mt-2"><DemoBadge /></div>}
            </section>
          </>
        )}

        {!loading && !attractions && !country && (
          <div className="mt-8 space-y-3">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
      </main>
    </>
  );
}
