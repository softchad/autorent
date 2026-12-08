import type { CustomerReservation } from "@/hooks/useCustomerReservations";
import { DEFAULT_PICKUP_HOUR, RETURN_BY_HOUR } from "@/features/dashboard/today";
import { formatDateShort, formatMoney } from "./format";

const timeline = {
  created: "Rezervacija sukurta",
  awaiting: "Laukia darbuotojo patvirtinimo",
  confirmed: "Patvirtinta",
  pickup: (date: string, hour: number) => `Paėmimas: ${date}, ${hour}:00`,
  ongoing: "Nuomos laikotarpis prasidėjo",
  returnBy: (date: string, hour: number) => `Grąžinimas: ${date}, iki ${hour}:00`,
  finished: "Nuomos laikotarpis baigėsi",
  rented: "Automobilis išnuomotas – toliau tvarkoma kaip nuomos užsakymas",
  notConfirmed: "Rezervacija nepatvirtinta iki paėmimo dienos",
  cancelledByCustomer: "Atšaukėte rezervaciją",
  cancelledByStaff: "Rezervaciją atšaukė AutoRent",
  cancelled: "Rezervacija atšaukta",
  feeApplied: (amount: string) => `Atšaukimo mokestis: ${amount}`,
  noFee: "Atšaukta nemokamai",
  state: { done: "atlikta", current: "dabar", upcoming: "laukia", failed: "nutraukta" },
};

export type StepState = 'done' | 'current' | 'upcoming' | 'failed';

export type TimelineStep = {
  key: string;
  label: string;
  state: StepState;
  // Papildoma eilutė po žingsniu, pvz. atšaukimo mokestis.
  detail?: string;
};

// Įprastas kelias: sukurta → patvirtinta → paėmimas → grąžinimas.
function normalPath(reservation: CustomerReservation, states: StepState[]): TimelineStep[] {
  const hour = reservation.paemimo_valanda ?? DEFAULT_PICKUP_HOUR;
  const pending = reservation.etapas === 'laukia_patvirtinimo';
  const labels = [
    timeline.created,
    pending ? timeline.awaiting : timeline.confirmed,
    reservation.etapas === 'nuomos_laikas' || reservation.etapas === 'pasibaigusi'
      ? timeline.ongoing
      : timeline.pickup(formatDateShort(reservation.rezervacijos_pradzia), hour),
    reservation.etapas === 'pasibaigusi'
      ? timeline.finished
      : timeline.returnBy(formatDateShort(reservation.rezervacijos_pabaiga), RETURN_BY_HOUR),
  ];
  const keys = ['created', 'confirmed', 'pickup', 'return'];
  return keys.map((key, index) => ({ key, label: labels[index], state: states[index] }));
}

function cancelledLabel(reservation: CustomerReservation): string {
  if (reservation.atsaukimo_tipas === 'klientas') return timeline.cancelledByCustomer;
  if (reservation.atsaukimo_tipas === 'darbuotojas') return timeline.cancelledByStaff;
  return timeline.cancelled;
}

function cancelledDetail(reservation: CustomerReservation): string | undefined {
  if (reservation.atsaukimo_mokestis == null) {
    return undefined;
  }
  return reservation.atsaukimo_mokestis > 0
    ? timeline.feeApplied(formatMoney(reservation.atsaukimo_mokestis))
    : timeline.noFee;
}

export function buildTimeline(reservation: CustomerReservation): TimelineStep[] {
  const created: TimelineStep = { key: 'created', label: timeline.created, state: 'done' };

  switch (reservation.etapas) {
    case 'laukia_patvirtinimo':
      return normalPath(reservation, ['done', 'current', 'upcoming', 'upcoming']);
    case 'patvirtinta':
      return normalPath(reservation, ['done', 'done', 'current', 'upcoming']);
    case 'nuomos_laikas':
      return normalPath(reservation, ['done', 'done', 'current', 'upcoming']);
    case 'pasibaigusi':
      return normalPath(reservation, ['done', 'done', 'done', 'done']);
    case 'isnuomota':
      return [
        created,
        { key: 'confirmed', label: timeline.confirmed, state: 'done' },
        { key: 'rented', label: timeline.rented, state: 'current' },
      ];
    case 'nepatvirtinta_laiku':
      return [created, { key: 'not-confirmed', label: timeline.notConfirmed, state: 'failed' }];
    case 'atsaukta':
      return [
        created,
        { key: 'cancelled', label: cancelledLabel(reservation), state: 'failed', detail: cancelledDetail(reservation) },
      ];
    default:
      // Nežinomas etapas (naujesnė serverio versija) – rodome bent tai, kas tikrai įvyko.
      return [created];
  }
}

// Žingsnio aprašas ekrano skaitytuvui: „Patvirtinta, atlikta“.
export function stepAccessibilityLabel(step: TimelineStep): string {
  const parts = [step.label, timeline.state[step.state]];
  if (step.detail) {
    parts.push(step.detail);
  }
  return parts.join(', ');
}
