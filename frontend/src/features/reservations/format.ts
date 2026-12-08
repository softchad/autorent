import type { CustomerReservation } from "@/hooks/useCustomerReservations";

const STAGE = {
  laukia_patvirtinimo: "Laukia patvirtinimo", patvirtinta: "Patvirtinta", nuomos_laikas: "Nuomos laikas",
  pasibaigusi: "Pasibaigusi", nepatvirtinta_laiku: "Nepatvirtinta", isnuomota: "Išnuomota", atsaukta: "Atšaukta",
};

export type ReservationStage = keyof typeof STAGE;

export function stageLabel(stage: string | undefined) {
  return stage && Object.hasOwn(STAGE, stage) ? STAGE[stage as ReservationStage] : "–";
}

const shortDate = new Intl.DateTimeFormat("lt-LT", { day: "numeric", month: "long", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long", timeZone: "UTC" });

const MAX_MONEY = Math.floor(Number.MAX_SAFE_INTEGER / 100);

// Formatuoja jau apskaičiuotą (pvz. serverio) sumą: 1234.5 → '1 234,50 €'.
// Nekeičia kainodaros ar apvalinimo taisyklių; netinkamą arba per didelę sumą atmeta klaida.
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new Error(`Netinkama suma: ${amount}`);
  }

  if (Math.abs(amount) > MAX_MONEY) {
    throw new Error(`Per didelė suma: ${amount}`);
  }

  const fixed = Math.abs(amount).toFixed(2);
  const [whole, cents] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  // Suapvalinus iki nulio ženklo nerodome („−0,00 €“ netenka prasmės).
  const sign = amount < 0 && Number(fixed) !== 0 ? '−' : '';

  return `${sign}${grouped},${cents} €`;
}

export const formatDateShort = (value: string) => shortDate.format(new Date(value));
export const formatDateLong = (value: string) => fullDate.format(new Date(value));
export const pickupTime = (hour: CustomerReservation["paemimo_valanda"]) => hour == null ? "–" : `${hour}:00`;