import type { CancellationPreviewOut } from "@/store/autorentApi";
import { formatMoney } from "./format";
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
export function cancellationLines(preview: CancellationPreviewOut): string[] {
  if (preview.lankstus) {
    return [
      `Lankstus atšaukimas iki ${freeUntil(preview.nemokamai_iki)}.`,
      `Nuomos mokestis netaikomas. Lieka mokėtina paslaugos suma ${formatMoney(preview.mokestis)}.`,
    ];
  }
  return preview.nemokamai
    ? [`Atšaukimas nemokamas iki ${freeUntil(preview.nemokamai_iki)}.`]
    : [`Atšaukimo mokestis – ${formatMoney(preview.mokestis)}.`];
}
