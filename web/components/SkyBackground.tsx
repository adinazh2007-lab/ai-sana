import Image from "next/image";

type Props = {
  mode?: "study" | "travel";
  className?: string;
};

/**
 * Фоновая SVG-иллюстрация: небо, облака, солнце и холмы.
 * В режиме "study" использует синюю палитру, в "travel" тёплую бирюзово-оранжевую.
 * Рисуется фиксированно за контентом страницы, pointer-events отключены.
 */
export default function SkyBackground({ mode = "study", className = "" }: Props) {
  const hillFar = mode === "study" ? "#BFE0F5" : "#BDEDE3";
  const hillNear = mode === "study" ? "#8FCBEF" : "#7FDBC9";
  const sun = mode === "study" ? "#FFD27A" : "#FF8A3D";
  const cloud = "#FFFFFF";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
      style={{ background: hillNear }}
    >
      <svg
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-[560px] w-full"
      >
        <defs>
          <linearGradient id="sky-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EAF6FF" />
            <stop offset="100%" stopColor="#F2F8FC" />
          </linearGradient>
        </defs>
        <rect width="1440" height="560" fill="url(#sky-gradient)" />

        <circle cx="1180" cy="120" r="70" fill={sun} opacity="0.9" />
        <circle cx="1180" cy="120" r="110" fill={sun} opacity="0.15" />

        <g fill={cloud} opacity="0.9">
          <ellipse cx="220" cy="110" rx="90" ry="34" />
          <ellipse cx="300" cy="95" rx="60" ry="28" />
          <ellipse cx="160" cy="95" rx="55" ry="24" />
        </g>
        <g fill={cloud} opacity="0.75">
          <ellipse cx="760" cy="70" rx="70" ry="26" />
          <ellipse cx="820" cy="85" rx="50" ry="20" />
        </g>

        <path
          d="M0 420 C 180 350, 340 460, 520 400 C 720 330, 900 440, 1100 380 C 1260 335, 1360 400, 1440 370 L1440 560 L0 560 Z"
          fill={hillFar}
        />
        <path
          d="M0 470 C 220 430, 420 520, 660 460 C 860 410, 1040 500, 1260 450 C 1340 432, 1400 455, 1440 448 L1440 560 L0 560 Z"
          fill={hillNear}
        />
      </svg>

      <Image
        src="/logo-watermark.png"
        alt=""
        width={298}
        height={274}
        className="absolute right-3 top-20 w-[170px] rotate-6 opacity-60 sm:right-10 sm:top-24 sm:w-[230px]"
      />

      {/* В тёмной теме притемняем дневную иллюстрацию, не перерисовывая её заново. */}
      <div className="absolute inset-0 hidden bg-[#050b14]/80 dark:block" />
    </div>
  );
}
