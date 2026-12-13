import { useId } from "react";

// Žibintų spalva rodo, kurioje sistemos dalyje esama: žydra – klientams, oranžinė – darbuotojams.
export const LIGHTS = { sky: "#6FD6FF", orange: "#FF8A2A", white: "#FFFFFF" } as const;
export type BrandLight = keyof typeof LIGHTS;

// Tos pačios formos naudojamos ir spausdinamoje sąskaitoje (InvoicePdfDocument.tsx).
export const BRAND_VIEWBOX = "0 0 804 284";
const ROOF = "M120 140 C160 80 190 40 250 28 C330 14 474 14 554 28 C614 40 644 80 684 140 C640 90 610 58 550 44 C474 30 330 30 254 44 C194 58 164 90 120 140 Z";
const HOOD = "M15 197 C60 164 110 153 170 157 C260 163 320 189 402 189 C484 189 544 163 634 157 C694 153 744 164 789 197 C744 177 694 168 634 170 C544 177 484 216 402 216 C320 216 260 177 170 170 C110 168 60 177 15 197 Z";
const MIRROR = "M5 120 C30 108 75 104 95 110 C102 113 108 130 111 142 C90 133 40 130 5 120 Z";
const LIGHT = "M47 218 L235 257 C245 260 254 265 260 270 L118 268 C92 268 70 250 47 218 Z";
export const BRAND_PATHS = { roof: ROOF, hood: HOOD, mirror: MIRROR, light: LIGHT };
const FLIP = "translate(804 0) scale(-1 1)";

function Pair({ d, fill }: { d: string; fill: string }) {
  return (
    <>
      <path d={d} fill={fill} />
      <path d={d} fill={fill} transform={FLIP} />
    </>
  );
}

export function BrandMark({ light = "sky", height = 18, className }: { light?: BrandLight; height?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const body = `url(#${id}b)`;
  const lamp = LIGHTS[light];
  return (
    <svg
      viewBox={BRAND_VIEWBOX}
      height={height}
      width={(height * 804) / 284}
      overflow="visible"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="284" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#C9D0D6" />
        </linearGradient>
        <filter id={`${id}g`} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>
      <g opacity={0.9} filter={`url(#${id}g)`}>
        <Pair d={LIGHT} fill={lamp} />
      </g>
      <path d={ROOF} fill={body} />
      <path d={HOOD} fill={body} />
      <Pair d={MIRROR} fill={body} />
      <Pair d={LIGHT} fill={lamp} />
    </svg>
  );
}

// Užrašas – išretintos didžiosios raidės: tokio pat lengvumo kaip plonos ženklo linijos.
// stacked – ženklas virš užrašo (prisijungimo langai, krovimo ekranas).
export function BrandLockup({
  light = "sky",
  size = 19,
  stacked = false,
  className = "",
}: {
  light?: BrandLight;
  size?: number;
  stacked?: boolean;
  className?: string;
}) {
  const word = (
    <span
      className="font-semibold uppercase leading-none"
      style={{ fontSize: Math.round(size * (stacked ? 0.6 : 0.72)), letterSpacing: "0.3em", marginRight: "-0.3em", fontStretch: "125%" }}
    >
      autorent
    </span>
  );
  return stacked ? (
    <span className={`inline-flex flex-col items-center gap-3 text-fg ${className}`}>
      <BrandMark light={light} height={Math.round(size * 1.6)} />
      {word}
    </span>
  ) : (
    <span className={`inline-flex items-center gap-3 text-fg ${className}`}>
      <BrandMark light={light} height={Math.round(size * 0.9)} />
      {word}
    </span>
  );
}
