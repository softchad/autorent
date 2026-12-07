import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { fetchCalendar } from "@/api/booking";
import {
  buildMonthGrid, dayRole, isDayPressable, selectDay, shiftMonth, toDayMap, yearMonthOf,
  type BookingRules, type DayMap, type DayStatus, type RangeProblem, type Selection,
} from "@/features/booking/calendarLogic";

const WEEKDAYS = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];
const MONTH_TITLE = new Intl.DateTimeFormat("lt-LT", { month: "long", year: "numeric", timeZone: "UTC" });
const DAY_LABEL = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long", timeZone: "UTC" });

const STATUS: Record<DayStatus, { label: string; tone: string }> = {
  praeitis: { label: "Praėjusi", tone: "text-dim" },
  laisva: { label: "Laisva", tone: "bg-ok/10 text-ok" },
  dalinai: { label: "Iš dalies laisva", tone: "bg-warn/10 text-warn" },
  uzimta: { label: "Užimta", tone: "bg-bad/10 text-bad line-through" },
};

const ROLE_LABEL = { start: "nuomos pradžia", end: "nuomos pabaiga", inside: "nuomos laikotarpis", none: "" };

function problemMessage(problem: RangeProblem, rules: BookingRules) {
  switch (problem) {
    case "past": return "Nuomos pradžia negali būti praeityje.";
    case "too_short": return `Trumpiausia nuoma – ${rules.min_paru} par.`;
    case "too_long": return `Ilgiausia nuoma – ${rules.max_paru} par.`;
    case "start_unavailable": return "Šią dieną nuomos pradėti negalima.";
    case "busy_inside": return "Pasirinktame laikotarpyje yra užimtų dienų.";
    case "not_loaded": return "Dar neįkeltos visos pasirinkto laikotarpio dienos.";
  }
}

export default function BookingCalendar({ carId, rules, todayClosed, selection, onChange }: {
  carId: number;
  rules: BookingRules;
  todayClosed: boolean;
  selection: Selection;
  onChange: (selection: Selection) => void;
}) {
  const [visible, setVisible] = useState(() => yearMonthOf(selection.from ?? rules.siandien));
  const { year, month } = visible;
  const [days, setDays] = useState<DayMap>({});
  const [request, setRequest] = useState<{ key: string; failed: boolean } | null>(null);
  const [retry, setRetry] = useState(0);
  const [problem, setProblem] = useState<RangeProblem | null>(null);

  const start = selection.to === null ? selection.from : null;
  const earliestMonth = yearMonthOf(rules.siandien);
  const startMonth = start ? yearMonthOf(start) : visible;
  const startIndex = startMonth.year * 12 + startMonth.month;
  const visibleIndex = year * 12 + month;
  const firstRequiredIndex = visibleIndex - startIndex <= Math.ceil(rules.max_paru / 28)
    ? Math.min(startIndex, visibleIndex) : visibleIndex;
  const key = `${visibleIndex}:${firstRequiredIndex}:${retry}:${rules.siandien}:${todayClosed}`;
  const loaded = request?.key === key;
  const failed = loaded && request.failed;

  useEffect(() => {
    const controller = new AbortController();
    const months = Array.from({ length: visibleIndex - firstRequiredIndex + 1 }, (_, index) =>
      shiftMonth({ year, month }, firstRequiredIndex + index - visibleIndex)
    );
    Promise.all(months.map((target) => fetchCalendar(carId, target.year, target.month, controller.signal)))
      .then((calendars) => {
        if (controller.signal.aborted) return;
        setDays(toDayMap(calendars.flatMap((calendar) => calendar.dienos)));
        setRequest({ key, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setRequest({ key, failed: true });
        controller.abort();
      });
    return () => controller.abort();
  }, [carId, year, month, key, visibleIndex, firstRequiredIndex]);

  function move(delta: number) {
    setProblem(null);
    setVisible(shiftMonth(visible, delta));
  }

  return (
    <section aria-label="Nuomos laikotarpis" className="space-y-2 border-b border-line px-5 py-4">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Ankstesnis mėnuo"
          disabled={visibleIndex <= earliestMonth.year * 12 + earliestMonth.month}
          onClick={() => move(-1)} className="rounded-lg bg-s2 p-2 text-muted hover:text-fg disabled:opacity-40">
          <FiChevronLeft />
        </button>
        <h2 className="text-sm font-semibold text-fg" aria-live="polite">
          {MONTH_TITLE.format(new Date(Date.UTC(year, month - 1, 1)))}
        </h2>
        <button type="button" aria-label="Kitas mėnuo"
          disabled={visibleIndex >= (earliestMonth.year + 2) * 12 + 12}
          onClick={() => move(1)} className="rounded-lg bg-s2 p-2 text-muted hover:text-fg disabled:opacity-40">
          <FiChevronRight />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => <span key={day} className="text-xs text-muted">{day}</span>)}
        {buildMonthGrid(visible).flat().map((date, index) => {
          if (!date) return <span key={index} />;
          const day = loaded && !failed ? days[date] : undefined;
          const status = day && STATUS[date === rules.siandien && todayClosed ? "uzimta" : day.busena];
          const role = dayRole(date, selection);
          const disabled = !loaded || failed || (todayClosed && date === rules.siandien) || !isDayPressable(day, selection);
          const label = [DAY_LABEL.format(new Date(date)), status?.label, ROLE_LABEL[role]].filter(Boolean).join(", ");
          return (
            <button type="button" key={date} disabled={disabled} aria-label={label} aria-pressed={role !== "none"}
              className={clsx("h-[34px] rounded-lg text-sm font-semibold enabled:hover:ring-1 enabled:hover:ring-sky",
                role === "start" || role === "end" ? "bg-sky text-page"
                  : role === "inside" ? "bg-sky/20 text-sky" : status?.tone ?? "text-dim")}
              onClick={() => {
                const result = selectDay(selection, date, days, rules);
                setProblem(result.problem);
                if (result.selection !== selection) onChange(result.selection);
              }}>
              {Number(date.slice(-2))}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {(["laisva", "dalinai", "uzimta"] as const).map((status) => (
          <span key={status} className={clsx("rounded px-1.5", STATUS[status].tone)}>{STATUS[status].label}</span>
        ))}
        <span className="rounded bg-sky/20 px-1.5 text-sky">Jūsų nuoma</span>
      </div>
      <p className="text-xs text-muted" role="status">
        {!loaded ? "Įkeliamas kalendorius…" : failed ? null : start ? "Pasirinkite grąžinimo datą." : "Pasirinkite paėmimo datą."}
      </p>
      {failed && <p role="alert" className="text-sm text-bad">
        Nepavyko įkelti kalendoriaus.{" "}
        <button type="button" className="underline" onClick={() => setRetry(retry + 1)}>Bandyti dar kartą</button>
      </p>}
      {problem && <p role="alert" className="text-sm text-bad">{problemMessage(problem, rules)}</p>}
    </section>
  );
}
