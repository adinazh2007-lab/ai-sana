type Props = {
  label: string;
  selected: boolean;
  onToggle: () => void;
  tone?: "blue" | "teal" | "orange";
  role?: "checkbox" | "button";
};

const TONES: Record<string, { on: string; off: string }> = {
  blue: { on: "bg-blue text-white border-blue", off: "bg-(--color-surface) text-navy border-navy/15" },
  teal: {
    on: "bg-teal-dark text-white border-teal-dark",
    off: "bg-(--color-surface) text-navy border-navy/15",
  },
  orange: {
    on: "bg-orange text-navy border-orange",
    off: "bg-(--color-surface) text-navy border-navy/15",
  },
};

/** Чип выбора (интересы, категории достопримечательностей и т.п.) с поддержкой aria. */
export default function Chip({ label, selected, onToggle, tone = "blue", role = "checkbox" }: Props) {
  const t = TONES[tone];
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "checkbox" ? selected : undefined}
      aria-pressed={role === "button" ? selected : undefined}
      onClick={onToggle}
      className={`chip ${selected ? t.on : t.off} hover:opacity-90`}
    >
      {label}
    </button>
  );
}
