"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Slider from "@/components/Slider";
import Chip from "@/components/Chip";
import Skeleton from "@/components/Skeleton";
import { useAuth, ApiError } from "@/lib/auth-context";
import { api } from "@/lib/api";
import type { LetterDraft, University } from "@/lib/types";

const FIELDS = ["IT и инженерия", "Бизнес", "Медицина", "Искусство", "Естественные науки"];

type SavedItem = { id: string; itemType: string; itemRef: string; createdAt: string };
type HistoryItem = { id: string; queryType: string; queryPayload: unknown; createdAt: string };

export default function ProfilePage() {
  const { user, loading, logout, updateProfile } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const [name, setName] = useState("");
  const [gpa, setGpa] = useState(3.5);
  const [ielts, setIelts] = useState(6.5);
  const [budget, setBudget] = useState(600);
  const [field, setField] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  // Подставляем значения из профиля после его асинхронной загрузки - легитимная
  // синхронизация с внешним состоянием, но set-state-in-effect не отличает её
  // от антипаттерна "setState в эффекте".
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setGpa(user.gpa ?? 3.5);
    setIelts(user.ielts ?? 6.5);
    setBudget(user.monthlyBudget ?? 600);
    setField(user.targetField ?? null);
  }, [user]);

  const [saved, setSaved] = useState<SavedItem[] | null>(null);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [universities, setUniversities] = useState<University[]>([]);
  const [letterDrafts, setLetterDrafts] = useState<LetterDraft[] | null>(null);

  useEffect(() => {
    if (!user) return;
    api.saved().then(setSaved).catch(() => setSaved([]));
    api.history().then(setHistory).catch(() => setHistory([]));
    api.universities().then(setUniversities).catch(() => void 0);
    api.letterDrafts().then(setLetterDrafts).catch(() => setLetterDrafts([]));
  }, [user]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function removeLetterDraft(id: string) {
    setLetterDrafts((prev) => prev && prev.filter((d) => d.id !== id));
    try {
      await api.deleteLetterDraft(id);
    } catch {
      api.letterDrafts().then(setLetterDrafts).catch(() => void 0);
    }
  }

  async function removeSavedUniversity(itemRef: string) {
    setSaved((prev) => prev && prev.filter((s) => !(s.itemType === "university" && s.itemRef === itemRef)));
    try {
      await api.removeSaved("university", itemRef);
    } catch {
      // Перечитываем с сервера, если удаление не удалось - проще, чем откатывать оптимистичное изменение.
      api.saved().then(setSaved).catch(() => void 0);
    }
  }

  if (loading || !user) {
    return (
      <>
        <SkyBackground mode="study" />
        <Header />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
          <Skeleton className="h-40 w-full" />
        </main>
      </>
    );
  }

  async function onSave() {
    setSaveState("saving");
    setSaveError(null);
    try {
      await updateProfile({
        name: name.trim() || undefined,
        gpa,
        ielts,
        monthlyBudget: budget,
        targetField: field ?? undefined,
      });
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setSaveError(err instanceof ApiError ? err.message : "Не удалось сохранить");
    }
  }

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl font-extrabold text-navy">Личный кабинет</h1>
            <p className="mt-1 text-navy/70">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="min-h-[44px] rounded-full bg-(--color-surface) px-5 text-sm font-bold text-navy shadow-sm hover:bg-navy/5"
          >
            Выйти
          </button>
        </div>

        <section className="card-soft mt-6 space-y-5 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">Учебные данные</h2>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">Имя</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input max-w-sm"
            />
          </label>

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
            <p className="mb-2 text-sm font-semibold text-navy">Желаемое направление</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Желаемое направление">
              {FIELDS.map((f) => (
                <Chip key={f} label={f} selected={field === f} onToggle={() => setField(f)} role="button" tone="blue" />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onSave}
              disabled={saveState === "saving"}
              className="min-h-[44px] rounded-full bg-blue px-5 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-60"
            >
              {saveState === "saving" ? "Сохраняем..." : "Сохранить"}
            </button>
            {saveState === "saved" && <span className="text-sm font-semibold text-teal-dark">Сохранено</span>}
            {saveState === "error" && <span className="text-sm font-semibold text-red-600">{saveError}</span>}
          </div>
        </section>

        <section className="card-soft mt-6 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">Избранные университеты</h2>
          {saved === null && <Skeleton className="mt-3 h-10 w-full" />}
          {saved !== null && saved.filter((s) => s.itemType === "university").length === 0 && (
            <p className="mt-3 text-sm text-navy/70">Пока нет избранных университетов.</p>
          )}
          {saved !== null && saved.filter((s) => s.itemType === "university").length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {saved
                .filter((s) => s.itemType === "university")
                .map((s) => {
                  const uni = universities.find((u) => u.id === s.itemRef);
                  return (
                    <span key={s.id} className="chip border-navy/10 bg-navy/5 text-navy/80">
                      {uni ? `${uni.name} (${uni.city})` : s.itemRef}
                      <button
                        type="button"
                        onClick={() => removeSavedUniversity(s.itemRef)}
                        aria-label="Убрать из избранного"
                        className="text-navy/40 hover:text-navy"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
            </div>
          )}
        </section>

        <section className="card-soft mt-6 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">История поиска</h2>
          {history === null && <Skeleton className="mt-3 h-10 w-full" />}
          {history !== null && history.length === 0 && (
            <p className="mt-3 text-sm text-navy/70">Пока нет истории поиска.</p>
          )}
          {history !== null && history.length > 0 && (
            <ul className="mt-3 space-y-2 text-sm text-navy/70">
              {history.slice(0, 20).map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 border-b border-navy/5 pb-2">
                  <span>{h.queryType}</span>
                  <span className="text-xs text-muted">{new Date(h.createdAt).toLocaleString("ru-RU")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-soft mt-6 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-bold text-navy">Мои документы</h2>
            <Link href="/study/documents" className="text-sm font-semibold text-blue hover:underline">
              Открыть чек-лист →
            </Link>
          </div>
          <p className="mt-2 text-sm text-navy/70">
            Прогресс по документам для визы и поступления сохраняется по каждой стране на страницах{" "}
            <Link href="/study/visa" className="font-semibold text-blue hover:underline">
              «Виза и документы»
            </Link>{" "}
            и{" "}
            <Link href="/study/documents" className="font-semibold text-blue hover:underline">
              «Чек-лист документов»
            </Link>
            .
          </p>
        </section>

        <section className="card-soft mt-6 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-bold text-navy">Мои письма</h2>
            <Link href="/study/guides/motivation-letter" className="text-sm font-semibold text-blue hover:underline">
              Открыть редактор →
            </Link>
          </div>
          {letterDrafts === null && <Skeleton className="mt-3 h-10 w-full" />}
          {letterDrafts !== null && letterDrafts.length === 0 && (
            <p className="mt-3 text-sm text-navy/70">Пока нет сохранённых черновиков мотивационного письма.</p>
          )}
          {letterDrafts !== null && letterDrafts.length > 0 && (
            <ul className="mt-3 space-y-2">
              {letterDrafts.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 border-b border-navy/5 pb-2">
                  <div>
                    <p className="text-sm font-semibold text-navy">{d.title}</p>
                    <p className="text-xs text-muted">
                      {d.targetUniversity ? `${d.targetUniversity} · ` : ""}
                      {new Date(d.updatedAt).toLocaleString("ru-RU")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLetterDraft(d.id)}
                    className="text-sm text-navy/40 hover:text-navy"
                  >
                    Удалить
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
