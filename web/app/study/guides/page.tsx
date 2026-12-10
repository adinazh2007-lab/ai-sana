import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";

const GUIDES = [
  {
    slug: "motivation-letter",
    title: "Мотивационное письмо",
    description: "Помогаем написать своё письмо, которое звучит как вы: структура, конструктор черновика и проверка на клише.",
    icon: "✉️",
  },
  {
    slug: "portfolio",
    title: "Портфолио",
    description: "Что включать по направлениям (IT, дизайн, бизнес, медицина), шаблон описания проекта и чек-лист готовности.",
    icon: "🗂️",
  },
];

export default function GuidesPage() {
  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Гайды</h1>
        <p className="mt-2 text-navy/70">Пошаговая помощь с частями заявки, которые обычно сложнее всего написать самому.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {GUIDES.map((g) => (
            <Link
              key={g.slug}
              href={`/study/guides/${g.slug}`}
              className="card-soft flex flex-col p-6 transition-transform hover:-translate-y-1"
            >
              <span className="text-2xl">{g.icon}</span>
              <h2 className="mt-3 font-heading text-xl font-bold text-navy">{g.title}</h2>
              <p className="mt-2 text-sm text-navy/70">{g.description}</p>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
