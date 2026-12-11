import Link from "next/link";
import type { CustomerReservation } from "@/hooks/useCustomerReservations";
import { groupReservations } from "@/features/reservations/grouping";
import { formatDateShort, formatMoney, pickupTime, stageLabel } from "@/features/reservations/format";

export default function ReservationList({ reservations, isLoading, error, retry }: {
  reservations: CustomerReservation[]; isLoading: boolean; error: string | null; retry: () => void;
}) {
  if (isLoading) return <p role="status">Kraunamos rezervacijos…</p>;
  if (error) return <p role="alert" className="text-bad">{error}{" "}<button type="button" className="underline" onClick={retry}>Bandyti dar kartą</button></p>;
  const { current, past } = groupReservations(reservations);
  return (
    <div className="space-y-6">
      <ReservationGroup title="Esamos" reservations={current} empty="Esamų rezervacijų nėra." />
      <ReservationGroup title="Buvusios" reservations={past} empty="Buvusių rezervacijų nėra." />
    </div>
  );
}

function ReservationGroup({ title, reservations, empty }: {
  title: string; reservations: CustomerReservation[]; empty: string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {!reservations.length && <p className="text-sm text-muted">{empty}</p>}
      <ul className="space-y-2">
        {reservations.map((item) => (
          <li key={item.rezervacijos_id}>
            <Link href={`/paskyra/rezervacijos/${item.rezervacijos_id}`}
              className="block rounded-xl border border-line bg-s1 p-4 hover:border-sky">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold text-fg">{item.marke} {item.modelis}</span>
                <span className="text-sm text-sky">{stageLabel(item.etapas)}</span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {formatDateShort(item.rezervacijos_pradzia)} – {formatDateShort(item.rezervacijos_pabaiga)} · Paėmimas {pickupTime(item.paemimo_valanda)}
              </p>
              <p className="mt-1 font-semibold text-fg">{formatMoney(item.viso_kaina)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}