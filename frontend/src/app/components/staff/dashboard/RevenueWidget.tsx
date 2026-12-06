import { clsx } from "clsx";
import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { EmptyLine } from "./parts";
import { daysLabel, euro, monthName, monthRevenue } from "@/features/dashboard/today";

// Šio mėnesio sąskaitų suma iki šiandien ir palyginimas su tuo pačiu praėjusio mėnesio laikotarpiu.
export default function RevenueWidget({ data, def, size, controls }: WidgetProps) {
  if (!data.invoices) {
    return (
      <WidgetFrame def={def} size={size} controls={controls} title={`${def.title} · ${monthName(data.today)}`}>
        <EmptyLine>{data.invoicesLoading ? "Įkeliama…" : "Sąskaitų įkelti nepavyko."}</EmptyLine>
      </WidgetFrame>
    );
  }
  const revenue = monthRevenue(data.invoices, data.orders, data.today);
  const change = revenue.changePercent;
  const split = [
    { value: euro(revenue.today), label: "šiandien" },
    { value: revenue.averageRental === null ? "–" : euro(revenue.averageRental), label: "vid. nuoma" },
    { value: revenue.averageDays === null ? "–" : daysLabel(revenue.averageDays), label: "vid. trukmė" },
  ];

  return (
    <WidgetFrame def={def} size={size} controls={controls} title={`${def.title} · ${revenue.month}`}>
      <p className="font-num mt-0.5 text-[38px] leading-tight text-fg">{euro(revenue.sum)}</p>
      <p className="mt-1 text-[12.5px] text-muted">
        {revenue.previousLabel} buvo {euro(revenue.previousSum)}
        {change !== null && (
          <>
            {" · "}
            <span className={clsx("font-semibold", change >= 0 ? "text-ok" : "text-bad")}>
              {change > 0 ? "+" : change < 0 ? "−" : ""}
              {Math.abs(change)}&nbsp;%
            </span>
          </>
        )}
      </p>
      <dl className="mt-3 flex flex-wrap gap-x-[18px] gap-y-2 border-t border-line pt-2.5">
        {split.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-[11.5px] text-muted">{label}</dt>
            <dd className="font-num text-[20px] leading-tight text-fg">{value}</dd>
          </div>
        ))}
      </dl>
    </WidgetFrame>
  );
}
