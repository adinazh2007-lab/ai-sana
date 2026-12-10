"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Skeleton from "@/components/Skeleton";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { LetterAnswers, LetterCheckResult, LetterDraft } from "@/lib/types";

const QUESTIONS: { key: keyof LetterAnswers; label: string; hint: string }[] = [
  { key: "whoAreYou", label: "Кто ты?", hint: "Пара слов о себе - откуда ты, чем занимаешься сейчас." },
  { key: "whyField", label: "Почему это направление?", hint: "Что привело тебя именно к этой специальности." },
  { key: "keyExperience", label: "Ключевой опыт", hint: "Проект, работа или курс, которые доказывают твой интерес." },
  { key: "achievement", label: "Достижение", hint: "Конкретный результат с цифрами, если есть - место, балл, процент." },
  { key: "whyUniversity", label: "Почему этот университет?", hint: "Что конкретно привлекает - лаборатория, профессор, программа." },
  { key: "whyYou", label: "Почему именно ты?", hint: "Сильные стороны, которые пригодятся на программе." },
  { key: "goals", label: "Планы после выпуска", hint: "Что будешь делать с этим образованием дальше." },
];

export default function MotivationLetterGuidePage() {
  const { user } = useAuth();

  const [answers, setAnswers] = useState<LetterAnswers>({});
  const [targetUniversity, setTargetUniversity] = useState("");
  const [text, setText] = useState("");
  const [report, setReport] = useState<LetterCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [buildingSkeleton, setBuildingSkeleton] = useState(false);

  const [drafts, setDrafts] = useState<LetterDraft[] | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    if (!user) return;
    api.letterDrafts().then(setDrafts).catch(() => setDrafts([]));
  }, [user]);

  function buildSkeleton() {
    setBuildingSkeleton(true);
    api
      .letterSkeleton({ answers, targetUniversity: targetUniversity || undefined })
      .then((res) => setText(res.text))
      .catch(() => void 0)
      .finally(() => setBuildingSkeleton(false));
  }

  function check() {
    if (!text.trim()) return;
    setChecking(true);
    api
      .letterCheck({ text, targetUniversity: targetUniversity || undefined })
      .then(setReport)
      .catch(() => void 0)
      .finally(() => setChecking(false));
  }

  async function saveDraft() {
    if (!user) return;
    setSaveState("saving");
    try {
      const created = await api.createLetterDraft({
        title: draftTitle || "Черновик письма",
        targetUniversity: targetUniversity || undefined,
        answers,
        text,
      });
      setDrafts((prev) => [created, ...(prev ?? [])]);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  async function removeDraft(id: string) {
    setDrafts((prev) => prev && prev.filter((d) => d.id !== id));
    try {
      await api.deleteLetterDraft(id);
    } catch {
      api.letterDrafts().then(setDrafts).catch(() => void 0);
    }
  }

  function openDraft(draft: LetterDraft) {
    setText(draft.text);
    setAnswers(draft.answers ?? {});
    setTargetUniversity(draft.targetUniversity ?? "");
    setReport(null);
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Мотивационное письмо</h1>
        <p className="mt-2 text-navy/70">Помогаем написать своё письмо, которое звучит как вы.</p>

        <section className="card-soft mt-6 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">Зачем письмо и как его читают</h2>
          <p className="mt-2 text-sm text-navy/70">
            Приёмная комиссия за день читает десятки похожих писем - письмо нужно не для красоты, а чтобы показать,
            что ты понимаешь, зачем идёшь именно на эту программу, и чем отличаешься от других кандидатов с похожими оценками.
          </p>
          <h3 className="mt-4 font-semibold text-navy">Структура из 5 частей</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-navy/70">
            <li>Кто ты и почему выбрал направление - без шаблонных фраз, с конкретным поводом.</li>
            <li>Ключевой опыт и достижение - то, что доказывает интерес словами, а не только оценками.</li>
            <li>Почему именно этот университет - конкретная причина, не общие слова про «качественное образование».</li>
            <li>Почему именно ты - сильные стороны, которые пригодятся на программе.</li>
            <li>Планы после выпуска - как эта программа встраивается в твою дальнейшую жизнь.</li>
          </ol>
          <h3 className="mt-4 font-semibold text-navy">Частые ошибки</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy/70">
            <li>Письмо подходит для любого университета - нет ни одной детали именно про этот вуз.</li>
            <li>Общие фразы вместо фактов: «я трудолюбивый» вместо конкретного примера, где это проявилось.</li>
            <li>Нет ответа на вопрос «что дальше» - письмо заканчивается на поступлении, а не на планах после.</li>
          </ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-red-500/5 p-4">
              <p className="text-xs font-bold text-red-600">Слабый абзац</p>
              <p className="mt-1 text-sm text-navy/70">
                «С детства мечтал учиться за границей. Я трудолюбивый и ответственный человек, и уверен, что справлюсь с программой.»
              </p>
            </div>
            <div className="rounded-2xl bg-teal-dark/5 p-4">
              <p className="text-xs font-bold text-teal-dark">Сильный абзац</p>
              <p className="mt-1 text-sm text-navy/70">
                «В 2023 году я написал приложение для учёта расходов класса, которым пользуются 40 человек, - тогда я понял,
                что хочу разобраться, как устроены системы с реальными пользователями, а не только учебные проекты.»
              </p>
            </div>
          </div>
        </section>

        <section className="card-soft mt-6 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">Конструктор черновика</h2>
          <p className="mt-1 text-sm text-navy/60">Ответь своими словами - из ответов соберётся черновик по структуре выше.</p>

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-navy">Университет (если уже выбрал)</span>
              <input
                type="text"
                value={targetUniversity}
                onChange={(e) => setTargetUniversity(e.target.value)}
                placeholder="Например, Технический университет Мюнхена"
                className="input max-w-md"
              />
            </label>
            {QUESTIONS.map((q) => (
              <label key={q.key} className="block">
                <span className="mb-1 block text-sm font-semibold text-navy">{q.label}</span>
                <span className="mb-1.5 block text-xs text-navy/50">{q.hint}</span>
                <textarea
                  value={answers[q.key] ?? ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))}
                  rows={2}
                  className="input resize-none"
                />
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={buildSkeleton}
            disabled={buildingSkeleton}
            className="mt-4 min-h-[44px] rounded-full bg-blue px-5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
          >
            {buildingSkeleton ? "Собираем..." : "Собрать черновик"}
          </button>
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="card-soft p-6">
            <h2 className="font-heading text-xl font-bold text-navy">Редактор</h2>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={16}
              placeholder="Собери черновик выше или вставь свой текст сюда..."
              className="input mt-3 resize-none font-body"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={check}
                disabled={checking || !text.trim()}
                className="min-h-[44px] rounded-full bg-teal-dark px-5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
              >
                {checking ? "Проверяем..." : "Проверить"}
              </button>
              {user && (
                <>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Название черновика"
                    className="input w-auto max-w-[180px]"
                  />
                  <button
                    type="button"
                    onClick={saveDraft}
                    disabled={saveState === "saving" || !text.trim()}
                    className="min-h-[44px] rounded-full bg-(--color-surface) px-5 text-sm font-bold text-navy shadow-sm hover:bg-navy/5 disabled:opacity-60"
                  >
                    {saveState === "saving" ? "Сохраняем..." : "Сохранить черновик"}
                  </button>
                  {saveState === "saved" && <span className="text-sm font-semibold text-teal-dark">Сохранено</span>}
                  {saveState === "error" && <span className="text-sm font-semibold text-red-600">Ошибка</span>}
                </>
              )}
            </div>
            <p className="mt-2 text-xs text-navy/50">
              Это конструктор и проверка - письмо пишешь ты сам, мы только подсказываем, что усилить.
            </p>
          </div>

          <div className="card-soft p-6">
            <h2 className="font-heading text-xl font-bold text-navy">Отчёт проверки</h2>
            {!report && <p className="mt-3 text-sm text-navy/60">Нажми «Проверить», чтобы увидеть балл и советы.</p>}
            {report && (
              <div className="mt-3 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="font-heading text-3xl font-extrabold text-navy">{report.score}</span>
                  <span className="text-sm text-navy/60">из 100, {report.wordCount} слов</span>
                </div>
                {report.strengths.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-teal-dark">Сильные стороны</p>
                    <ul className="mt-1 space-y-1 text-sm text-navy/70">
                      {report.strengths.map((s, i) => (
                        <li key={i}>✓ {s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {report.issues.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-orange">Что усилить</p>
                    <ul className="mt-1 space-y-2 text-sm text-navy/70">
                      {report.issues.map((issue, i) => (
                        <li key={i} className="rounded-xl bg-navy/5 p-2.5">
                          {issue.message}
                          {issue.excerpt && <span className="mt-1 block text-xs italic text-navy/50">«{issue.excerpt}»</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {user && (
          <section className="card-soft mt-6 p-6">
            <h2 className="font-heading text-xl font-bold text-navy">Мои черновики</h2>
            {drafts === null && <Skeleton className="mt-3 h-10 w-full" />}
            {drafts !== null && drafts.length === 0 && <p className="mt-3 text-sm text-navy/70">Пока нет сохранённых черновиков.</p>}
            {drafts !== null && drafts.length > 0 && (
              <ul className="mt-3 space-y-2">
                {drafts.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 border-b border-navy/5 pb-2">
                    <button type="button" onClick={() => openDraft(d)} className="text-left text-sm font-semibold text-navy hover:text-blue">
                      {d.title}
                    </button>
                    <button type="button" onClick={() => removeDraft(d.id)} className="text-sm text-navy/40 hover:text-red-600">
                      Удалить
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  );
}
