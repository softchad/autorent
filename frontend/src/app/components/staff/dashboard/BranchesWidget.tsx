import { clsx } from "clsx";
import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { branchRows } from "@/features/dashboard/today";

const cell = "border-t border-line py-1.5 text-right tabular-nums";

// Kiekvieno miesto šiandiena: laisvi automobiliai, šiandienos išdavimai ir grąžinimai (planas), vėluojantys grąžinti.
export default function BranchesWidget({ data, def, size, controls }: WidgetProps) {
  const rows = branchRows(data.cars, data.reservations, data.orders, data.locations, data.today, data.now);

  return (
    <WidgetFrame def={def} size={size} controls={controls}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[300px] border-collapse text-[12.5px] text-fg-soft">
          <thead>
            <tr className="text-[11px] text-muted">
              <th scope="col" className="pb-1.5 pt-1 text-left font-semibold">Miestas</th>
              <th scope="col" className="pb-1.5 pt-1 text-right font-semibold">Laisvi</th>
              <th scope="col" className="pb-1.5 pt-1 text-right font-semibold">Išduodama šiandien</th>
              <th scope="col" className="pb-1.5 pt-1 text-right font-semibold">Grąžinama šiandien</th>
              <th scope="col" className="pb-1.5 pt-1 text-right font-semibold">Vėluoja</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.city}>
                <th scope="row" className="border-t border-line py-1.5 text-left font-semibold text-fg">{row.city}</th>
                <td className={cell}>{row.free}</td>
                <td className={cell}>{row.issuing}</td>
                <td className={cell}>{row.returning}</td>
                <td className={clsx(cell, row.late > 0 && "font-semibold text-bad")}>{row.late}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </WidgetFrame>
  );
}
