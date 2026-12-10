"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";
import Chip from "@/components/Chip";

const STORAGE_KEY = "portfolio-checklist-progress";

const TABS: { key: string; label: string; items: string[] }[] = [
  {
    key: "it",
    label: "IT",
    items: [
      "2-4 законченных проекта (не учебных «для галочки») с кодом на GitHub",
      "Для каждого проекта - что за задача, какой стек, твоя роль в команде",
      "Хотя бы один проект с реальными пользователями или открытым доступом (ссылка/демо)",
      "Короткое README на английском, если подаёшь документы за границу",
    ],
  },
  {
    key: "design",
    label: "Дизайн",
    items: [
      "5-10 лучших работ, а не всё подряд - качество важнее количества",
      "По каждой работе: задача, твой процесс (эскизы/итерации), финальный результат",
      "Разные типы работ, если направление широкое (UI, иллюстрация, брендинг)",
      "Ссылка на живой сайт-портфолио или PDF хорошего качества",
    ],
  },
  {
    key: "business",
    label: "Бизнес и экономика",
    items: [
      "Кейсы/проекты с измеримым результатом (рост продаж, экономия, охват)",
      "Участие в кейс-чемпионатах, стартап-проектах или бизнес-клубах",
      "Аналитические работы - исследования, презентации, модели",
      "Короткое описание своей роли в каждом проекте, если он командный",
    ],
  },
  {
    key: "medicine",
    label: "Медицина и наука",
    items: [
      "Исследовательские или лабораторные работы с описанием методики и результата",
      "Участие в научных конференциях, олимпиадах, публикациях (даже студенческих)",
      "Волонтёрский или клинический опыт, если есть",
      "Рекомендации от научного руководителя или преподавателя по ключевой работе",
    ],
  },
];

export default function PortfolioGuidePage() {
  const [tab, setTab] = useState(TABS[0].key);
  const [done, setDone] = useState<Set<string>>(new Set());

  // Подставляем прогресс из localStorage после монтирования - легитимная
  // синхронизация с внешним хранилищем, но set-state-in-effect не отличает её
  // от антипаттерна "setState в эффекте".
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setDone(new Set(JSON.parse(raw) as string[]));
    } catch {
      // игнорируем некорректные данные в localStorage
    }
  }, []);

  function toggle(item: string) {
    const next = new Set(done);
    if (next.has(item)) next.delete(item);
    else next.add(item);
    setDone(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  }

  const activeTab = TABS.find((t) => t.key === tab)!;
  const progress = Math.round((activeTab.items.filter((i) => done.has(`${tab}:${i}`)).length / activeTab.items.length) * 100);

  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Портфолио</h1>
        <p className="mt-2 text-navy/70">Что собрать по направлению и как описать проект, чтобы было видно, что сделал именно ты.</p>

        <section className="card-soft mt-6 p-6">
          <h2 className="font-heading text-xl font-bold text-navy">Шаблон описания проекта</h2>
          <p className="mt-2 text-sm text-navy/70">Для каждой работы в портфолио опиши четыре вещи:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-navy/70">
            <li><strong>Задача</strong> - что нужно было решить и почему это важно.</li>
            <li><strong>Что сделал лично ты</strong> - особенно важно в командных проектах.</li>
            <li><strong>Инструменты</strong> - технологии, методы, материалы.</li>
            <li><strong>Результат в цифрах</strong> и ссылка - метрика, оценка, отзыв, демо-ссылка.</li>
          </ol>
        </section>

        <section className="mt-6">
          <h2 className="font-heading text-xl font-bold text-navy">Что включать по направлениям</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Направление">
            {TABS.map((t) => (
              <Chip key={t.key} label={t.label} selected={tab === t.key} onToggle={() => setTab(t.key)} role="button" tone="blue" />
            ))}
          </div>

          <div className="card-soft mt-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-navy">Чек-лист готовности</h3>
              <p className="text-sm font-bold text-blue">{progress}%</p>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
              <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${progress}%` }} />
            </div>
            <ul className="mt-4 space-y-3">
              {activeTab.items.map((item) => {
                const itemKey = `${tab}:${item}`;
                return (
                  <li key={itemKey} className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={done.has(itemKey)}
                      onChange={() => toggle(itemKey)}
                      aria-label={item}
                      className="mt-1 h-5 w-5 min-h-[20px] min-w-[20px] accent-blue"
                    />
                    <p className={`text-sm ${done.has(itemKey) ? "text-navy/40 line-through" : "text-navy/80"}`}>{item}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
