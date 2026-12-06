import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { CarRow, EmptyLine, MoreLink, ROW_LIMIT } from "./parts";
import { OUT_OF_SERVICE } from "@/features/dashboard/today";

// Automobiliai servise ir remonte. Grįžimo datos sistema nesaugo, todėl jos nerodomos.
export default function ServiceWidget({ data, def, size, controls }: WidgetProps) {
  const cars = data.cars
    .filter((car) => OUT_OF_SERVICE.has(car.automobilio_statusas))
    .sort((a, b) => a.numeris.localeCompare(b.numeris, "lt"));

  return (
    <WidgetFrame def={def} size={size} controls={controls} count={cars.length ? String(cars.length) : undefined}>
      {cars.length === 0 ? (
        <EmptyLine>Servise automobilių nėra</EmptyLine>
      ) : (
        <ul>
          {cars.slice(0, ROW_LIMIT).map((car) => (
            <CarRow
              key={car.automobilio_id}
              plate={car.numeris}
              model={`${car.marke} ${car.modelis}`}
              sub={[car.automobilio_statusas === "remonte" ? "Remontas" : "Servisas", car.lokacija?.miestas].filter(Boolean).join(" · ")}
            />
          ))}
        </ul>
      )}
      {cars.length > ROW_LIMIT && <MoreLink href="/fleet">Visas parkas</MoreLink>}
    </WidgetFrame>
  );
}
