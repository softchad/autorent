import type { CustomerReservation } from "@/hooks/useCustomerReservations";

export function cancellationState(reservation: CustomerReservation) {
  if (reservation.veiksmai?.includes("atsaukti") && reservation.atsaukimas) {
    return { kind: "available", preview: reservation.atsaukimas } as const;
  }
  if ((reservation.etapas === "laukia_patvirtinimo" || reservation.etapas === "patvirtinta") && !reservation.atsaukimas) {
    return { kind: "branch" } as const;
  }
  return { kind: "unavailable" } as const;
}

const deadline = new Intl.DateTimeFormat("lt-LT", { timeZone: "Europe/Vilnius", dateStyle: "long", timeStyle: "short" });

export function freeUntil(value: string) {
  const utc = Date.parse(value.replace(/(\.\d{3})\d+/, "$1"));
  return Number.isFinite(utc) ? deadline.format(utc) : "–";
}