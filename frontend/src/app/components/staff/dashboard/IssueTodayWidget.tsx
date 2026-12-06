import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { CarRow, EmptyLine, MoreLink, ROW_LIMIT, Tag, smallButton } from "./parts";
import { DEFAULT_PICKUP_HOUR, ISSUED, ISSUE_DUE, issueRows } from "@/features/dashboard/today";

// Šiandien prasidedančios patvirtintos rezervacijos pagal paėmimo valandą: neišduotos su „Išduoti“, išduotos – blyškios.
export default function IssueTodayWidget({ data, def, size, controls, onReservationAction }: WidgetProps) {
  const hour = (h: number | null) => h ?? DEFAULT_PICKUP_HOUR;
  const rows = issueRows(data.reservations, data.today);
  const left = rows.filter((r) => r.etapas === ISSUE_DUE).length;

  return (
    <WidgetFrame def={def} size={size} controls={controls} count={rows.length ? `${left} liko` : undefined}>
      {rows.length === 0 ? (
        <EmptyLine>Šiandien išdavimų nėra</EmptyLine>
      ) : (
        <ul>
          {rows.slice(0, ROW_LIMIT).map((r) => {
            const car = data.carById.get(r.automobilio_id);
            const issued = r.etapas === ISSUED;
            return (
              <CarRow
                key={r.rezervacijos_id}
                time={`${String(hour(r.paemimo_valanda)).padStart(2, "0")}:00`}
                plate={car?.numeris ?? "—"}
                model={car ? `${car.marke} ${car.modelis}` : `Automobilis #${r.automobilio_id}`}
                sub={`${data.clientName(r.kliento_id)} · ${r.dienu_skaicius} d.`}
                done={issued}
                right={
                  issued ? (
                    <Tag tone="ok">išduota</Tag>
                  ) : (
                    <button type="button" className={smallButton} onClick={() => onReservationAction("rent", r)}>
                      Išduoti
                    </button>
                  )
                }
              />
            );
          })}
        </ul>
      )}
      {rows.length > ROW_LIMIT && <MoreLink href="/reservations">Visi išdavimai ({rows.length})</MoreLink>}
    </WidgetFrame>
  );
}
