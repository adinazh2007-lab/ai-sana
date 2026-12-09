"use client";

import { useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

type Props = {
  tone?: "blue" | "teal";
  suggestions?: string[];
};

/**
 * Блок "Остались вопросы? Спроси ИИ": поле ввода, пузырьки сообщений,
 * индикатор печати, ответ приходит по словам через SSE (/api/chat).
 * EventSource не подходит, так как запрос идёт методом POST - поэтому
 * стрим разбирается вручную через fetch + ReadableStream.
 */
export default function ChatWidget({ tone = "blue", suggestions = [] }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const accent = tone === "teal" ? "bg-teal-dark" : "bg-blue";

  async function send(text: string) {
    const message = text.trim();
    if (!message || isStreaming) return;

    setError(null);
    setInput("");
    const history = messages;
    setMessages((prev) => [...prev, { role: "user", content: message }, { role: "assistant", content: "" }]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Сервер ответил ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const raw of events) {
          const lines = raw.split("\n");
          const eventType = lines.find((l) => l.startsWith("event:"))?.slice(6).trim();
          const data = lines
            .filter((l) => l.startsWith("data:"))
            .map((l) => l.slice(5).trimStart())
            .join("\n");

          if (eventType === "meta") {
            try {
              setSource(JSON.parse(data).source ?? null);
            } catch {
              // игнорируем некорректный meta-пакет
            }
          } else if (eventType === "done") {
            // стрим завершён
          } else if (data) {
            setMessages((prev) => {
              const next = [...prev];
              next[next.length - 1] = { ...next[next.length - 1], content: next[next.length - 1].content + data };
              return next;
            });
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось получить ответ");
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <section className="card-soft p-5">
      <h2 className="font-heading font-bold text-navy">Остались вопросы? Спроси ИИ</h2>

      <div className="mt-3 max-h-80 space-y-2 overflow-y-auto scrollbar-thin" aria-live="polite">
        {messages.length === 0 && <p className="text-sm text-navy/50">Задай вопрос про учёбу или поездку.</p>}
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                m.role === "user" ? `${accent} text-white` : "bg-navy/5 text-navy"
              }`}
            >
              {m.content || (isStreaming && idx === messages.length - 1 ? <TypingDots /> : "")}
            </div>
          </div>
        ))}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">Ошибка: {error}</p>}

      {suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              disabled={isStreaming}
              className="chip border-navy/10 bg-(--color-surface) text-xs disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Напиши вопрос..."
          aria-label="Вопрос ИИ-советнику"
          className="h-11 flex-1 rounded-full border border-navy/15 bg-(--color-surface) px-4 text-sm text-navy outline-none focus:border-blue"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          className={`min-h-[44px] rounded-full ${accent} px-5 text-sm font-bold text-white disabled:opacity-50`}
        >
          Отправить
        </button>
      </form>

      <p className="mt-2 text-xs text-navy/50">
        ИИ может ошибаться, проверяй на официальных сайтах.
        {source && ` Источник ответа: ${source === "fallback" ? "шаблон" : "ИИ"}.`}
      </p>
    </section>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1" aria-label="ИИ печатает">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-navy/40 [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-navy/40 [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-navy/40" />
    </span>
  );
}
