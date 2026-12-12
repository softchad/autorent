"use client";

import { useState } from "react";
import ConfirmActionModal from "@/app/components/staff/ConfirmActionModal";
import { reservationMoney } from "@/app/components/staff/ReservationDetails";
import { useCreateOrderMutation, useUpdateReservationMutation, type CarOut, type ReservationOut } from "@/store/autorentApi";
import { formatApiError } from "@/utils/formatApiError";
import { rentOrderFrom } from "@/utils/rentOrder";
import type { ReservationAction } from "./WidgetFrame";

// Tie patys veiksmai ir tekstai kaip rezervacijų puslapyje (Commit 4).
const texts: Record<ReservationAction, { title: string; label: string; message: string; error: string }> = {
  approve: { title: "Patvirtinti rezervaciją?", label: "Patvirtinti", message: "Rezervacija patvirtinta.", error: "Nepavyko patvirtinti rezervacijos." },
  rent: { title: "Sukurti nuomos užsakymą?", label: "Išnuomoti", message: "", error: "Nepavyko sukurti užsakymo." },
  cancel: { title: "Atšaukti rezervaciją?", label: "Atšaukti rezervaciją", message: "Rezervacija atšaukta.", error: "Nepavyko atšaukti rezervacijos." },
};

type Props = {
  action: ReservationAction;
  reservation: ReservationOut;
  car: CarOut | undefined;
  clientName: string;
  darbuotojoId: number | undefined;
  onClose: () => void;
  onDone: (message: string) => void;
};

export default function ReservationActionModal({ action, reservation: r, car, clientName, darbuotojoId, onClose, onDone }: Props) {
  const [updateReservation] = useUpdateReservationMutation();
  const [createOrder] = useCreateOrderMutation();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (busy || (action === "cancel" && !reason.trim())) return;
    setBusy(true);
    setError(null);
    try {
      let message = texts[action].message;
      if (action === "approve") {
        await updateReservation({ rezervacijosId: r.rezervacijos_id, reservationUpdate: { busena: "patvirtinta" } }).unwrap();
      } else if (action === "cancel") {
        await updateReservation({
          rezervacijosId: r.rezervacijos_id,
          reservationUpdate: { busena: "atšaukta", atsaukimo_priezastis: reason.trim() },
        }).unwrap();
      } else {
        const created = await createOrder({ orderCreate: rentOrderFrom(r, car?.lokacija, darbuotojoId) }).unwrap();
        message = `Sukurtas užsakymas #${created.uzsakymo_id}. Tęskite skiltyje „Užsakymai“.`;
      }
      onDone(message);
    } catch (err) {
      setError(formatApiError(err, err instanceof Error ? err.message : texts[action].error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmActionModal
      title={texts[action].title}
      confirmLabel={texts[action].label}
      onClose={onClose}
      onConfirm={confirm}
      busy={busy}
      disabled={action === "cancel" && !reason.trim()}
      error={error}
      destructive={action === "cancel"}
    >
      <p>
        Rezervacija #{r.rezervacijos_id} · {car ? `${car.marke} ${car.modelis}` : `#${r.automobilio_id}`} · {clientName}
      </p>
      {action === "rent" && <p className="mt-2 text-muted">Rezervacijos suma su paslaugomis {reservationMoney(r.viso_kaina)}.</p>}
      {action === "cancel" && <p className="mt-2 text-muted">Klientui atšaukimo mokestis netaikomas. Už pasirinktas paslaugas mokėti nereikės.</p>}
      {action === "cancel" && (
        <label className="mt-3 block">
          <span className="font-medium">Atšaukimo priežastis</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={3}
            required
            disabled={busy}
            className="mt-1 block w-full rounded-lg border border-line bg-s2 p-2 text-fg"
          />
        </label>
      )}
    </ConfirmActionModal>
  );
}
