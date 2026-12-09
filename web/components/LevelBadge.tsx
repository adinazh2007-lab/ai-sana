import type { ChanceLevel } from "@/lib/types";

const STYLES: Record<ChanceLevel, { label: string; bg: string; text: string }> = {
  high: { label: "Высокие шансы", bg: "bg-teal-dark/10", text: "text-teal-dark" },
  medium: { label: "Средние шансы", bg: "bg-orange/15", text: "text-orange" },
  low: { label: "Низкие шансы", bg: "bg-red-100 dark:bg-red-500/20", text: "text-red-600 dark:text-red-400" },
};

export default function LevelBadge({ level }: { level: ChanceLevel }) {
  const s = STYLES[level];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
}

export function levelColor(level: ChanceLevel) {
  return level === "high" ? "#0B7A70" : level === "medium" ? "#FF8A3D" : "#E5484D";
}
