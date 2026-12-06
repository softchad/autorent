import { clsx } from "clsx";
import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { useGetAvailableCarsQuery } from "@/store/autorentApi";
import { addDays, type IsoDate } from "@/utils/isoDate";
import { nearlyFull, nextDays, shortDayLabel } from "@/features/dashboard/today";

// Laikymai baigiasi savaime, todėl skaičius kartą per minutę paklausiamas iš naujo.
const POLL_MS = 60_000;

// Kiek automobilių laisva kiekvieną iš artimiausių 7 dienų – ta pati serverio užklausa ir taisyklės kaip katalogo
// (rezervacijos, užsakymai, aktyvūs laikymai, servisas).
export default function AvailabilityWidget({ data, def, size, controls }: WidgetProps) {
  return (
    <WidgetFrame def={def} size={size} controls={controls}>
      <ol className="mt-1.5 grid grid-cols-7 gap-1.5">
        {nextDays(data.today, 7).map((date, i) => (
          <DayCell key={date} date={date} isToday={i === 0} total={data.cars.length} />
        ))}
      </ol>
    </WidgetFrame>
  );
}

function DayCell({ date, isToday, total }: { date: IsoDate; isToday: boolean; total: number }) {
  const { data: free, isLoading, isError } = useGetAvailableCarsQuery(
    { dateFrom: date, dateTo: addDays(date, 1) },
    { pollingInterval: POLL_MS, selectFromResult: (result) => ({ ...result, data: result.data?.length }) },
  );
  const known = free !== undefined && !isError;
  const full = known && nearlyFull(free, total);

  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={clsx(
        "min-w-0 rounded-lg px-1 py-[18px] text-center",
        full ? "bg-accent/12" : "bg-s2",
        isToday && "shadow-[inset_0_0_0_1px_var(--color-sky)]",
      )}
    >
      <span className="block truncate text-[11px] text-muted">
        {isToday ? (
          <>
            <span className="sm:hidden">{shortDayLabel(date)}</span>
            <span className="hidden sm:inline">Šiandien</span>
          </>
        ) : (
          shortDayLabel(date)
        )}
      </span>
      <b className="font-num mt-1.5 block text-[34px] leading-none text-fg">{known ? free : "–"}</b>
      <span className={clsx("mt-1 block text-[11px] leading-tight", full ? "font-semibold text-accent" : "text-muted")}>
        {isLoading ? "…" : !known ? "neįkelta" : full ? "beveik pilna" : `iš ${total}`}
      </span>
    </li>
  );
}
