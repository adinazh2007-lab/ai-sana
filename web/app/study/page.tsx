"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Slider from "@/components/Slider";
import Chip from "@/components/Chip";
import LevelBadge, { levelColor } from "@/components/LevelBadge";
import { AiWarning, DemoBadge, AiError } from "@/components/AiNotice";
import { SkeletonCardRow } from "@/components/Skeleton";
import Skeleton from "@/components/Skeleton";
import ChatWidget from "@/components/ChatWidget";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { ChanceInput, ChancesResponse, RecommendResponse } from "@/lib/types";

const FIELDS = ["IT и инженерия", "Бизнес", "Медицина", "Искусство", "Естественные науки"];

export default function StudyPage() {
  const { user, updateProfile } = useAuth();

  const [gpa, setGpa] = useState(3.5);
  const [ielts, setIelts] = useState(6.5);
  const [budget, setBudget] = useState(600);
  const [field, setField] = useState(FIELDS[0]);
  const [profileFilled, setProfileFilled] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  // Для вошедшего пользователя один раз подставляем значения из профиля -
  // легитимная синхронизация с внешним состоянием (профиль грузится асинхронно),
  // но set-state-in-effect не отличает её от антипаттерна.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!user || profileFilled) return;
    if (user.gpa != null) setGpa(user.gpa);
    if (user.ielts != null) setIelts(user.ielts);
    if (user.monthlyBudget != null) setBudget(user.monthlyBudget);
    if (user.targetField) setField(user.targetField);
    setProfileFilled(true);
  }, [user, profileFilled]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const input: ChanceInput = useMemo(
    () => ({ gpa, ielts, budgetUsd: budget, field }),
    [gpa, ielts, budget, field],
  );

  async function saveToProfile() {
    setSaveState("saving");
    try {
      await updateProfile({ gpa, ielts, monthlyBudget: budget, targetField: field });
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  const [chances, setChances] = useState<ChancesResponse | null>(null);
  const [chancesError, setChancesError] = useState<string | null>(null);
  const [chancesLoading, setChancesLoading] = useState(true);

  const [recommend, setRecommend] = useState<RecommendResponse | null>(null);
  const [recommendError, setRecommendError] = useState<string | null>(null);
  const [recommendLoading, setRecommendLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadChances();
      loadRecommend();
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpa, ielts, budget, field]);

  function loadChances() {
    setChancesLoading(true);
    setChancesError(null);
    api
      .studyChances(input)
      .then(setChances)
      .catch((e) => setChancesError(e instanceof ApiError ? e.message : "Не удалось загрузить шансы"))
      .finally(() => setChancesLoading(false));
  }

  function loadRecommend() {
    setRecommendLoading(true);
    setRecommendError(null);
    api
      .studyRecommend(input)
      .then((res) => {
        setRecommend(res);
        if (user) api.recordHistory("study_recommend", input).catch(() => {});
      })
      .catch((e) => setRecommendError(e instanceof ApiError ? e.message : "Не удалось загрузить рекомендации"))
      .finally(() => setRecommendLoading(false));
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Подбор и шансы</h1>
        <p className="mt-2 max-w-2xl text-navy/70">
          Передвигай ползунки - шансы по странам пересчитываются сразу, без ИИ. Карточки ниже
          с объяснением &laquo;почему&raquo; подбирает ИИ.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
          <section className="card-soft space-y-6 p-6">
            <Slider id="gpa" label="GPA" value={gpa} min={0} max={4} step={0.1} onChange={setGpa} tone="blue" />
            <Slider id="ielts" label="IELTS" value={ielts} min={0} max={9} step={0.5} onChange={setIelts} tone="blue" />
            <Slider
              id="budget"
              label="Бюджет в месяц"
              value={budget}
              min={100}
              max={2000}
              step={50}
              unit=" USD"
              onChange={setBudget}
              tone="blue"
            />
            <div>
              <p className="mb-2 text-sm font-semibold text-navy">Направление обучения</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Направление обучения">
                {FIELDS.map((f) => (
                  <Chip key={f} label={f} selected={field === f} onToggle={() => setField(f)} role="button" tone="blue" />
                ))}
              </div>
            </div>

            {user && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={saveToProfile}
                  disabled={saveState === "saving"}
                  className="min-h-[44px] rounded-full bg-(--color-surface) px-4 text-sm font-bold text-navy shadow-sm hover:bg-navy/5 disabled:opacity-60"
                >
                  {saveState === "saving" ? "Сохраняем..." : "Сохранить мои данные в профиль"}
                </button>
                {saveState === "saved" && <span className="text-sm font-semibold text-teal-dark">Сохранено</span>}
                {saveState === "error" && <span className="text-sm font-semibold text-red-600">Ошибка</span>}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-heading text-xl font-bold text-navy">Шансы по странам</h2>
            {chancesError && <AiError message={chancesError} onRetry={loadChances} />}
            {!chancesError && chancesLoading && (
              <div className="mt-3 space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            )}
            {!chancesError && !chancesLoading && chances && (
              <div className="mt-3 space-y-3">
                {chances.results.map((r) => (
                  <div key={r.countrySlug} className="card-soft p-5">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/study/country/${r.countrySlug}`} className="font-heading text-lg font-bold text-navy hover:underline">
                        {r.countryName}
                      </Link>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-navy">{r.percent}%</span>
                        <LevelBadge level={r.level} />
                      </div>
                    </div>
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${r.percent}%`, background: levelColor(r.level) }}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.improveTips.map((tip) => (
                        <span key={tip} className="chip border-navy/10 bg-navy/5 text-xs text-navy/70">
                          {tip}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {chances.isDemoData && <DemoBadge />}
              </div>
            )}

            <h2 className="mt-8 font-heading text-xl font-bold text-navy">Топ-3 с объяснением от ИИ</h2>
            {recommendError && <AiError message={recommendError} onRetry={loadRecommend} />}
            {!recommendError && recommendLoading && <div className="mt-3"><SkeletonCardRow /></div>}
            {!recommendError && !recommendLoading && recommend && (
              <>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  {recommend.items.map((item) => (
                    <div key={item.countrySlug} className="card-soft flex flex-col p-5">
                      <div className="flex items-center justify-between">
                        <Link href={`/study/country/${item.countrySlug}`} className="font-heading font-bold text-navy hover:underline">
                          {item.countryName}
                        </Link>
                        <span className="rounded-full bg-blue/10 px-2.5 py-1 text-xs font-bold text-blue">
                          {item.matchPercent}%
                        </span>
                      </div>
                      <ul className="mt-3 space-y-1.5 text-sm text-navy/70">
                        {item.reasons.map((reason, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="text-blue">•</span>
                            {reason}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={`/study/visa?country=${item.countrySlug}`}
                        className="mt-3 text-sm font-semibold text-blue hover:underline"
                      >
                        Виза и документы →
                      </Link>
                    </div>
                  ))}
                </div>
                <div className="mt-2">
                  <AiWarning />
                  {recommend.isDemoData && <DemoBadge />}
                </div>
              </>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/study/plan"
                className="min-h-[44px] rounded-full bg-blue px-5 py-2 text-sm font-bold text-white shadow-sm hover:opacity-90 flex items-center"
              >
                Составить план подготовки
              </Link>
              <Link
                href="/study/catalog"
                className="min-h-[44px] rounded-full bg-(--color-surface) px-5 py-2 text-sm font-bold text-navy shadow-sm hover:bg-navy/5 flex items-center"
              >
                Университеты и стипендии
              </Link>
              <Link
                href="/study/compare"
                className="min-h-[44px] rounded-full bg-(--color-surface) px-5 py-2 text-sm font-bold text-navy shadow-sm hover:bg-navy/5 flex items-center"
              >
                Сравнить страны
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-10">
          <ChatWidget
            tone="blue"
            suggestions={["А если бюджет $500?", "А если IELTS 7.0?", "Где обучение бесплатное?"]}
          />
        </div>
      </main>
    </>
  );
}
