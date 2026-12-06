import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { OUT_OF_SERVICE } from "@/features/dashboard/today";

// Automobilių būsenos dabar – pagal automobilio_statusas.
export default function FleetNowWidget({ data, def, size, controls }: WidgetProps) {
  const count = (test: (status: string) => boolean) => data.cars.filter((car) => test(car.automobilio_statusas)).length;
  const figures = [
    { value: count((s) => s === "laisvas"), label: "laisvi" },
    { value: count((s) => s === "isnuomotas"), label: "išnuomoti" },
    { value: count((s) => OUT_OF_SERVICE.has(s)), label: "servise" },
  ];

  return (
    <WidgetFrame def={def} size={size} controls={controls}>
      <dl className="mt-1 grid grid-cols-2 gap-x-3.5 gap-y-2.5">
        {figures.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-[12px] text-muted">{label}</dt>
            <dd className="font-num text-[30px] leading-[1.1] text-fg">{value}</dd>
          </div>
        ))}
      </dl>
    </WidgetFrame>
  );
}
