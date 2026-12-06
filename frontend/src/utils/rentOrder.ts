import type { OrderCreate } from "@/store/autorentApi";

type RentableReservation = {
  rezervacijos_id: number;
  kliento_id: number;
  automobilio_id: number;
  rezervacijos_pradzia: string;
  rezervacijos_pabaiga: string;
};

// Rezervacijos išdavimas (rezervacija → užsakymas). Kainą ir paslaugas serveris nustato pagal rezervaciją (Commit 4).
// Naudoja rezervacijų puslapis ir suvestinė.
export function rentOrderFrom(
  reservation: RentableReservation,
  location: { vietos_id: number } | null | undefined,
  darbuotojoId: number | undefined,
): OrderCreate {
  if (darbuotojoId === undefined || !location) throw new Error("Nepavyko nustatyti automobilio paėmimo vietos.");
  return {
    rezervacijos_id: reservation.rezervacijos_id,
    kliento_id: reservation.kliento_id,
    automobilio_id: reservation.automobilio_id,
    darbuotojo_id: darbuotojoId,
    nuomos_data: reservation.rezervacijos_pradzia,
    grazinimo_data: reservation.rezervacijos_pabaiga,
    paemimo_vietos_id: location.vietos_id,
    grazinimo_vietos_id: location.vietos_id,
    uzsakymo_busena: "patvirtinta",
  };
}
