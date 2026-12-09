type SourceProps = {
  updatedAt?: string;
};

/** Значок "Источник: база проекта, обновлено [дата]" под ответами RAG/LLM. */
export function SourceBadge({ updatedAt }: SourceProps) {
  const date = updatedAt ?? new Date().toLocaleDateString("ru-RU");
  return (
    <p className="mt-2 text-xs text-muted">
      Источник: база проекта, обновлено {date}
    </p>
  );
}

/** Предупреждение о возможных ошибках ИИ, выводится под каждым ИИ-блоком. */
export function AiWarning() {
  return (
    <p className="mt-1 text-xs text-muted">
      ИИ может ошибаться, проверяй на официальных сайтах.
    </p>
  );
}

/** Бейдж "Демо-данные", пока база не заполнена реальными данными. */
export function DemoBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-orange/20 px-2.5 py-1 text-xs font-bold text-orange-dark text-navy">
      Демо-данные
    </span>
  );
}

/** Блок ошибки с кнопкой "Повторить". */
export function AiError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card-soft flex flex-col items-start gap-3 border border-red-100 p-5 dark:border-red-500/30">
      <p className="text-sm font-semibold text-navy">
        Не удалось получить ответ ИИ: {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-[44px] rounded-full bg-blue px-5 text-sm font-bold text-white hover:opacity-90"
      >
        Повторить
      </button>
    </div>
  );
}
