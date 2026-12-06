import Link from "next/link";
import { clsx } from "clsx";
import type { ReactNode } from "react";

// Bendri suvestinės valdiklių elementai.

export function Plate({ number }: { number: string }) {
  return (
    <span className="inline-flex h-5 shrink-0 items-stretch overflow-hidden rounded-[3px] border-[1.5px] border-plate-edge bg-plate text-plate-ink">
      <b aria-hidden className="grid w-[9px] place-items-end justify-center bg-plate-eu pb-0.5 text-[7px] font-bold leading-none text-plate-eu-ink">LT</b>
      <span className="font-num grid place-items-center px-1.5 text-[12px] tracking-[0.04em]">{number}</span>
    </span>
  );
}

const tones = {
  ok: "bg-ok/10 text-ok",
  warn: "bg-warn/12 text-warn",
  bad: "bg-bad/12 text-bad",
};

export function Tag({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={clsx("whitespace-nowrap rounded px-[7px] py-0.5 text-[11px] font-semibold", tones[tone])}>{children}</span>;
}

export const smallButton =
  "inline-flex items-center rounded-md border border-line bg-s2 px-[9px] py-[3px] text-[11.5px] font-semibold text-fg transition hover:border-line-strong hover:bg-s3 disabled:opacity-50";
export const smallPrimaryButton =
  "inline-flex items-center rounded-md border border-accent bg-accent px-[9px] py-[3px] text-[11.5px] font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50";
export const smallGhostButton =
  "inline-flex items-center rounded-md border border-line px-[9px] py-[3px] text-[11.5px] font-semibold text-fg transition hover:bg-s2 disabled:opacity-50";

type CarRowProps = {
  time?: ReactNode;
  plate: string;
  model: string;
  sub: string;
  right?: ReactNode;
  done?: boolean;
  late?: boolean;
};

// Eilutė su laiku, numeriu, modeliu ir veiksmu ar žyma dešinėje (išdavimai, grąžinimai, servisas).
export function CarRow({ time, plate, model, sub, right, done = false, late = false }: CarRowProps) {
  return (
    <li className={clsx("grid items-center gap-2.5 border-t border-line py-[9px] first:border-t-0", time !== undefined ? "grid-cols-[50px_1fr_auto]" : "grid-cols-[1fr_auto]", done && "opacity-45")}>
      {time !== undefined && <span className={clsx("font-num text-[16px]", late ? "text-bad" : "text-fg")}>{time}</span>}
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-[7px] text-[13px] font-semibold text-fg">
          <Plate number={plate} />
          <span className="truncate">{model}</span>
        </div>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">{sub}</p>
      </div>
      {right ?? <span />}
    </li>
  );
}

export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="py-2 text-[13px] text-muted">{children}</p>;
}

// Kai sąraše daugiau eilučių nei telpa – nuoroda į pilną puslapį.
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-1 block border-t border-line pt-2 text-[12px] font-semibold text-sky hover:underline">
      {children} →
    </Link>
  );
}

export const ROW_LIMIT = 6;
