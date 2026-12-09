import Link from "next/link";
import Header from "@/components/Header";
import SkyBackground from "@/components/SkyBackground";

export default function HomePage() {
  return (
    <>
      <SkyBackground mode="study" />
      <Header />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip border-navy/10 bg-(--color-surface) text-navy/70">
            Университетский проект AI Sana
          </span>
          <h1 className="mt-5 font-heading text-4xl font-extrabold leading-tight text-navy sm:text-5xl">
            Куда поехать учиться или путешествовать?
          </h1>
          <p className="mt-4 text-lg text-navy/70">
            ИИ-советник поможет оценить шансы на учёбу за рубежом, составить план
            подготовки и подобрать направление для путешествия под твой бюджет.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <ModeCard
            href="/study"
            tone="study"
            title="Учёба"
            description="Подбор страны, оценка шансов на поступление, план подготовки, университеты и стипендии."
            bullets={["Шансы по GPA, IELTS и бюджету", "План на 6-12 месяцев", "Сравнение стран"]}
          />
          <ModeCard
            href="/travel"
            tone="travel"
            title="Путешествия"
            description="Подбор направления по бюджету, сезону и интересам, идея маршрута и достопримечательности."
            bullets={["Топ-3 направления", "Бюджет на неделю", "Достопримечательности"]}
          />
        </div>

        <p className="mx-auto mt-10 max-w-xl text-center text-sm text-muted">
          ИИ может ошибаться, проверяй важные данные на официальных сайтах университетов,
          посольств и визовых центров.
        </p>
      </main>
    </>
  );
}

function ModeCard({
  href,
  tone,
  title,
  description,
  bullets,
}: {
  href: string;
  tone: "study" | "travel";
  title: string;
  description: string;
  bullets: string[];
}) {
  const isStudy = tone === "study";
  return (
    <Link
      href={href}
      className="card-soft group relative flex flex-col overflow-hidden p-7 transition-transform hover:-translate-y-1"
      style={{
        background: isStudy
          ? "linear-gradient(160deg,var(--color-surface) 55%,var(--color-tint-study) 100%)"
          : "linear-gradient(160deg,var(--color-surface) 55%,var(--color-tint-travel) 100%)",
      }}
    >
      <div
        className="flex h-14 w-14 items-center justify-center rounded-[18px] text-2xl text-white"
        style={{
          background: isStudy
            ? "linear-gradient(135deg,var(--color-blue),var(--color-navy))"
            : "linear-gradient(135deg,var(--color-teal),var(--color-orange))",
        }}
      >
        {isStudy ? "🎓" : "✈️"}
      </div>
      <h2 className="mt-5 font-heading text-2xl font-bold text-navy">{title}</h2>
      <p className="mt-2 text-navy/70">{description}</p>
      <ul className="mt-4 space-y-2 text-sm text-navy/70">
        {bullets.map((b) => (
          <li key={b} className="flex items-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: isStudy ? "var(--color-blue)" : "var(--color-teal-dark)" }}
            />
            {b}
          </li>
        ))}
      </ul>
      <span
        className={`mt-6 inline-flex min-h-[44px] w-fit items-center justify-center rounded-full px-6 text-sm font-bold text-white ${
          isStudy ? "bg-blue" : "bg-teal-dark"
        }`}
      >
        Выбрать
      </span>
    </Link>
  );
}
