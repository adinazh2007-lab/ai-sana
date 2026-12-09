type Props = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  tone?: "blue" | "teal";
};

/** Ползунок с подписью и значением, пересчёт происходит на лету через onChange. */
export default function Slider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  tone = "blue",
}: Props) {
  const percent = ((value - min) / (max - min)) * 100;
  const accent = tone === "teal" ? "var(--color-teal-dark)" : "var(--color-blue)";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-semibold text-navy">
          {label}
        </label>
        <span className="rounded-full bg-navy/5 px-2.5 py-1 text-sm font-bold text-navy">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, ${accent} ${percent}%, var(--color-track-empty) ${percent}%)`,
        }}
        className={`slider-track slider-${tone} h-2 w-full min-h-[44px] cursor-pointer appearance-none rounded-full`}
      />
    </div>
  );
}
