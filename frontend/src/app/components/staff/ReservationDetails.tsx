import type { ReservationOut } from "@/store/autorentApi";
import { cancellationLines } from "@/features/reservations/cancellation";
import ReservationStageBadge from "./ReservationStageBadge";

const money = new Intl.NumberFormat("lt-LT", { style: "currency", currency: "EUR" });
const vilniusDateTime = new Intl.DateTimeFormat("lt-LT", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Vilnius",
});

const cancellationLabels = new Map([
  ["klientas", "Atšaukė klientas"],
  ["darbuotojas", "Atšaukė darbuotojas"],
  ["isnuomota", "Paversta nuomos užsakymu"],
]);

export function reservationMoney(amount: number | null | undefined): string {
  return amount == null ? "–" : money.format(amount);
}

export function pickupTime(hour: number | null | undefined): string {
  return hour == null ? "Nepasirinkta" : `${String(hour).padStart(2, "0")}:00`;
}

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "–";
  // Rezervacijos laiko žymos DB saugomos UTC be laiko juostos.
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? "–" : vilniusDateTime.format(date);
}

export default function ReservationDetails({ reservation }: { reservation: ReservationOut }) {
  const extras = reservation.paslaugos ?? [];
  const rentalTotal = reservation.kaina_parai * reservation.dienu_skaicius;

  return (
    <div className="mt-5 space-y-4 border-t border-line pt-4">
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs text-muted">Etapas</dt>
          <dd className="mt-1"><ReservationStageBadge stage={reservation.etapas} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Paėmimo valanda</dt>
          <dd className="mt-1">{pickupTime(reservation.paemimo_valanda)}</dd>
        </div>
      </dl>

      <section className="rounded-xl border border-line bg-page p-4">
        <h3 className="font-semibold">Kainos išskaidymas</h3>
        <div className="mt-3 flex justify-between gap-4">
          <span className="text-muted">
            Automobilio nuoma <span className="whitespace-nowrap">({reservation.dienu_skaicius} × {reservationMoney(reservation.kaina_parai)})</span>
          </span>
          <span className="shrink-0">{reservationMoney(rentalTotal)}</span>
        </div>
        <h4 className="mt-3 text-xs font-semibold text-muted">Papildomos paslaugos</h4>
        {extras.length > 0 ? (
          <ul className="mt-1 space-y-1">
            {extras.map((extra) => (
              <li key={extra.kodas} className="flex justify-between gap-4">
                <span>{extra.pavadinimas} <span className="text-muted">({reservationMoney(extra.kaina_parai)} / parai)</span></span>
                <span className="shrink-0">{reservationMoney(extra.suma)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-muted">Nepasirinkta</p>
        )}
        <div className="mt-3 flex justify-between gap-4 border-t border-line pt-3 font-semibold">
          <span>Iš viso</span>
          <span>{reservationMoney(reservation.viso_kaina)}</span>
        </div>
      </section>

      {reservation.atsaukimas && (
        <section className="space-y-1">
          <h3 className="font-semibold">Kliento atšaukimas</h3>
          {cancellationLines(reservation.atsaukimas).map((line) => <p key={line}>{line}</p>)}
        </section>
      )}

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">Sąlygų versija</dt>
          <dd className="mt-1">{reservation.salygu_versija ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Sąlygos priimtos</dt>
          <dd className="mt-1">{formatTimestamp(reservation.salygos_priimtos)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Atšaukimo tipas</dt>
          <dd className="mt-1">{cancellationLabels.get(reservation.atsaukimo_tipas ?? "") ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Atšaukimo laikas</dt>
          <dd className="mt-1">{formatTimestamp(reservation.atsaukta)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Atšaukimo mokestis</dt>
          <dd className="mt-1">{reservationMoney(reservation.atsaukimo_mokestis)}</dd>
        </div>
        {reservation.atsaukimo_priezastis && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted">Atšaukimo priežastis</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words">{reservation.atsaukimo_priezastis}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
