import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { CarRow, EmptyLine, MoreLink, ROW_LIMIT, Tag } from "./parts";
import { RETURN_BY_HOUR, lateLabel, returnRows, shortDateLabel } from "@/features/dashboard/today";

// Šiandienos grąžinimai ir dar negrąžinti iš ankstesnių dienų. Vėluojantys – viršuje, grąžinti – apačioje ir blyškūs.
export default function ReturnTodayWidget({ data, def, size, controls }: WidgetProps) {
  const rows = returnRows(data.orders, data.today, data.now);

  const lateCount = rows.filter((row) => row.late > 0).length;
  const pending = rows.filter((row) => !row.returned).length;
  const count = lateCount > 0 ? `${lateCount} vėluoja` : rows.length ? `${pending} liko` : undefined;

  return (
    <WidgetFrame def={def} size={size} controls={controls} count={count}>
      {rows.length === 0 ? (
        <EmptyLine>Šiandien grąžinimų nėra</EmptyLine>
      ) : (
        <ul>
          {rows.slice(0, ROW_LIMIT).map(({ order: o, returned, late }) => {
            const car = data.carById.get(o.automobilio_id);
            const today = o.grazinimo_data === data.today;
            return (
              <CarRow
                key={o.uzsakymo_id}
                time={today ? `${RETURN_BY_HOUR}:00` : <span className="text-[12px]">{shortDateLabel(o.grazinimo_data)}</span>}
                late={late > 0}
                plate={car?.numeris ?? "—"}
                model={car ? `${car.marke} ${car.modelis}` : `Automobilis #${o.automobilio_id}`}
                sub={[data.clientName(o.kliento_id), data.cityOf(o.grazinimo_vietos_id)].filter(Boolean).join(" · ")}
                done={returned}
                right={
                  returned ? <Tag tone="ok">grąžinta</Tag> : late > 0 ? <Tag tone="bad">vėluoja {lateLabel(late)}</Tag> : undefined
                }
              />
            );
          })}
        </ul>
      )}
      {rows.length > ROW_LIMIT && <MoreLink href="/orders">Visi grąžinimai ({rows.length})</MoreLink>}
    </WidgetFrame>
  );
}
