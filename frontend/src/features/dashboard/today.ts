// Suvestinės skaičiavimai: grynosios funkcijos, laikas – Vilniaus (nepriklauso nuo naršyklės laiko juostos).
import { addDays, diffDays, toIsoDate, type IsoDate } from "@/utils/isoDate";
import { vilniusDateOf, vilniusLocalToUtcMs, vilniusOffsetHours } from "@/features/booking/vilniusTime";

const MS_PER_MINUTE = 60_000;

// Tos pačios taisyklės kaip backend booking_rules.py ir availability_service.py.
export const RETURN_BY_HOUR = 10;
export const DEFAULT_PICKUP_HOUR = 12;
// Automobilis pas klientą, kol užsakymas neužbaigtas.
export const CAR_OUT_ORDER = new Set(["patvirtinta", "vykdoma"]);
export const OUT_OF_SERVICE = new Set(["servise", "remonte"]);

const WEEKDAYS = ["Sekmadienis", "Pirmadienis", "Antradienis", "Trečiadienis", "Ketvirtadienis", "Penktadienis", "Šeštadienis"];
const WEEKDAYS_SHORT = ["S", "Pr", "A", "T", "K", "Pn", "Š"];
const MONTHS_NOMINATIVE = ["sausis", "vasaris", "kovas", "balandis", "gegužė", "birželis", "liepa", "rugpjūtis", "rugsėjis", "spalis", "lapkritis", "gruodis"];
const MONTHS_GENITIVE = ["sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio", "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio"];
const MONTHS_ACCUSATIVE = ["sausį", "vasarį", "kovą", "balandį", "gegužę", "birželį", "liepą", "rugpjūtį", "rugsėjį", "spalį", "lapkritį", "gruodį"];
const MONTHS_SHORT = ["saus.", "vas.", "kov.", "bal.", "geg.", "birž.", "liep.", "rugp.", "rugs.", "spal.", "lapkr.", "gruod."];

const parts = (date: IsoDate) => date.split("-").map(Number) as [number, number, number];
const weekdayOf = (date: IsoDate) => {
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
const pad = (n: number) => String(n).padStart(2, "0");

// Vilniaus data ir laikas („HH:MM“) nurodytu momentu.
export function vilniusNow(nowMs: number): { date: IsoDate; time: string } {
  const shifted = new Date(nowMs + vilniusOffsetHours(nowMs) * 3_600_000);
  return { date: vilniusDateOf(nowMs), time: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}` };
}

// „Šeštadienis, gruodžio 5“
export function longDateLabel(date: IsoDate): string {
  const [, m, d] = parts(date);
  return `${WEEKDAYS[weekdayOf(date)]}, ${MONTHS_GENITIVE[m - 1]} ${d}`;
}

// „Š 6“ – 7 dienų langeliui.
export function shortDayLabel(date: IsoDate): string {
  return `${WEEKDAYS_SHORT[weekdayOf(date)]} ${parts(date)[2]}`;
}

// „gruod. 12–15“, per du mėnesius – „gruod. 30 – saus. 2“.
export function dateRangeLabel(from: IsoDate, to: IsoDate): string {
  const [, fm, fd] = parts(from);
  const [, tm, td] = parts(to);
  return fm === tm ? `${MONTHS_SHORT[fm - 1]} ${fd}–${td}` : `${MONTHS_SHORT[fm - 1]} ${fd} – ${MONTHS_SHORT[tm - 1]} ${td}`;
}

export const shortDateLabel = (date: IsoDate) => `${MONTHS_SHORT[parts(date)[1] - 1]} ${parts(date)[2]}`;
export const monthName = (date: IsoDate) => MONTHS_NOMINATIVE[parts(date)[1] - 1];

// Kiek minučių praėjo nuo grąžinimo termino (grąžinimo dienos 10:00 Vilniaus laiku); 0 – dar nevėluoja.
export function lateMinutes(returnDate: IsoDate, nowMs: number): number {
  const late = Math.floor((nowMs - vilniusLocalToUtcMs(returnDate, RETURN_BY_HOUR)) / MS_PER_MINUTE);
  return late > 0 ? late : 0;
}

// Grąžinimo vėlavimas iki paros – minučių tikslumu („42 min“, „1 val. 59 min“), ilgesnis – dienomis.
export function lateLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) {
    const rest = minutes % 60;
    return rest ? `${Math.floor(minutes / 60)} val. ${rest} min` : `${Math.floor(minutes / 60)} val.`;
  }
  return `${Math.floor(minutes / (24 * 60))} d.`;
}

// „42 min“, „3 val.“, „2 d.“ – pokalbio laukimui.
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} val.`;
  return `${Math.floor(minutes / (24 * 60))} d.`;
}

// Serverio laikas be juostos (DB now(), pvz. pokalbio atnaujinimo_data) – Vilniaus laikas; su juosta – kaip nurodyta.
export function serverTimeToUtcMs(iso: string): number {
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso)) return Date.parse(iso);
  const [date, time = "00:00:00"] = iso.split("T");
  const [y, m, d] = parts(date);
  const [h = 0, mi = 0, sec = 0] = time.split(":").map(Number);
  const asIfUtc = Date.UTC(y, m - 1, d, h, mi, Math.floor(sec));
  return asIfUtc - vilniusOffsetHours(asIfUtc - 2 * 3_600_000) * 3_600_000;
}

// Pokalbio laukimas: mažiau nei para – warn, para ir daugiau – bad.
export function waitingTone(sinceIso: string, nowMs: number): { minutes: number; tone: "warn" | "bad" } {
  const minutes = Math.max(0, Math.floor((nowMs - serverTimeToUtcMs(sinceIso)) / MS_PER_MINUTE));
  return { minutes, tone: minutes >= 24 * 60 ? "bad" : "warn" };
}

// Artimiausios n dienų nuo šiandien (imtinai).
export const nextDays = (today: IsoDate, n: number): IsoDate[] => Array.from({ length: n }, (_, i) => addDays(today, i));

// „Beveik pilna“, kai laisvų liko ne daugiau kaip 10 % parko.
export const nearlyFull = (free: number, total: number) => total > 0 && free <= total * 0.1;

type CarLike = { automobilio_id: number; automobilio_statusas: string };
type ReservationLike = { automobilio_id: number; etapas: string; rezervacijos_pradzia: string; paemimo_valanda: number | null; rezervacijos_id: number };
type OrderLike = { uzsakymo_id: number; automobilio_id: number; uzsakymo_busena: string; nuomos_data: string; grazinimo_data: string };

export const ISSUE_DUE = "nuomos_laikas";
export const ISSUED = "isnuomota";

// Šiandien išduodamos rezervacijos (dar neišduotos ir jau išduotos) pagal paėmimo valandą.
export function issueRows<R extends ReservationLike>(reservations: R[], today: IsoDate): R[] {
  const hour = (h: number | null) => h ?? DEFAULT_PICKUP_HOUR;
  return reservations
    .filter((r) => r.rezervacijos_pradzia === today && (r.etapas === "patvirtinta" || r.etapas === ISSUE_DUE || r.etapas === ISSUED))
    .sort((a, b) => hour(a.paemimo_valanda) - hour(b.paemimo_valanda) || a.rezervacijos_id - b.rezervacijos_id);
}

// Šiandienos grąžinimai ir dar negrąžinti iš ankstesnių dienų: vėluojantys viršuje, grąžinti – apačioje.
export function returnRows<O extends OrderLike>(orders: O[], today: IsoDate, nowMs: number) {
  return orders
    .filter((o) =>
      (CAR_OUT_ORDER.has(o.uzsakymo_busena) && o.grazinimo_data <= today) ||
      (o.grazinimo_data === today && o.uzsakymo_busena === "užbaigta"))
    .map((order) => {
      const returned = order.uzsakymo_busena === "užbaigta";
      return { order, returned, late: returned ? 0 : lateMinutes(order.grazinimo_data, nowMs) };
    })
    .sort((a, b) => Number(a.returned) - Number(b.returned) || b.late - a.late || a.order.uzsakymo_id - b.order.uzsakymo_id);
}

type InvoiceLike = { order_id: number; total: number; invoice_date: string };

export type Revenue = {
  month: string;
  sum: number;
  previousLabel: string;
  previousSum: number;
  changePercent: number | null;
  today: number;
  averageRental: number | null;
  averageDays: number | null;
};

// Šio mėnesio pajamos iki šiandien ir tas pats praėjusio mėnesio laikotarpis (1–N d.; trumpesniame mėnesyje – iki galo).
export function monthRevenue(invoices: InvoiceLike[], orders: OrderLike[], today: IsoDate): Revenue {
  const [y, m, d] = parts(today);
  const monthStart = toIsoDate(y, m, 1);
  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevStart = toIsoDate(prevYear, prevMonth, 1);
  const prevLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const prevDay = Math.min(d, prevLastDay);
  const prevEnd = toIsoDate(prevYear, prevMonth, prevDay);

  const inRange = (from: IsoDate, to: IsoDate) => invoices.filter((i) => i.invoice_date.slice(0, 10) >= from && i.invoice_date.slice(0, 10) <= to);
  const sumOf = (list: InvoiceLike[]) => list.reduce((acc, i) => acc + Number(i.total), 0);

  const current = inRange(monthStart, today);
  const sum = sumOf(current);
  const previousSum = sumOf(inRange(prevStart, prevEnd));
  const orderById = new Map(orders.map((o) => [o.uzsakymo_id, o]));
  const durations = current
    .map((i) => orderById.get(i.order_id))
    .filter((o) => o !== undefined)
    .map((o) => Math.max(1, diffDays(o.nuomos_data, o.grazinimo_data)));

  return {
    month: MONTHS_NOMINATIVE[m - 1],
    sum,
    previousLabel: `${capitalize(MONTHS_ACCUSATIVE[prevMonth - 1])} iki ${prevDay} d.`,
    previousSum,
    changePercent: previousSum > 0 ? Math.round(((sum - previousSum) / previousSum) * 100) : null,
    today: sumOf(inRange(today, today)),
    averageRental: current.length ? sum / current.length : null,
    averageDays: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
  };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type LocatedCar = CarLike & { lokacija: { miestas: string } | null };
type LocatedOrder = OrderLike & { grazinimo_vietos_id: number };
type LocationLike = { vietos_id: number; miestas: string };

export type BranchRow = { city: string; free: number; issuing: number; returning: number; late: number };

// Padalinių lentelė – tie patys šiandienos išdavimai ir grąžinimai kaip valdikliuose, suskirstyti pagal miestą:
// išdavimas – automobilio vietos miestas (iš ten jis išduodamas), grąžinimas – grąžinimo vietos miestas.
// Miestai – vietų tvarka; vienas miestas gali turėti kelias vietas.
export function branchRows(
  cars: LocatedCar[], reservations: ReservationLike[], orders: LocatedOrder[], locations: LocationLike[], today: IsoDate, nowMs: number,
): BranchRow[] {
  const cityOfLocation = new Map(locations.map((l) => [l.vietos_id, l.miestas]));
  const cityOfCar = new Map(cars.map((car) => [car.automobilio_id, car.lokacija?.miestas]));
  const rows = new Map<string, BranchRow>();
  for (const l of locations) {
    if (!rows.has(l.miestas)) rows.set(l.miestas, { city: l.miestas, free: 0, issuing: 0, returning: 0, late: 0 });
  }
  const row = (city: string | undefined) => (city ? rows.get(city) : undefined);
  for (const car of cars) {
    const r = car.automobilio_statusas === "laisvas" ? row(car.lokacija?.miestas) : undefined;
    if (r) r.free += 1;
  }
  for (const reservation of issueRows(reservations, today)) {
    const r = row(cityOfCar.get(reservation.automobilio_id));
    if (r) r.issuing += 1;
  }
  for (const { order, late } of returnRows(orders, today, nowMs)) {
    const r = row(cityOfLocation.get(order.grazinimo_vietos_id));
    if (!r) continue;
    if (order.grazinimo_data === today) r.returning += 1;
    if (late > 0) r.late += 1;
  }
  return [...rows.values()];
}

// „18 420 €“ – be centų; tarpai nelaužomi, kad suma nesuskiltų į dvi eilutes.
export function euro(amount: number): string {
  const grouped = String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return `${grouped}\u00a0€`;
}

// „3,1 d.“
export const daysLabel = (days: number) => `${days.toFixed(1).replace(".", ",")} d.`;
