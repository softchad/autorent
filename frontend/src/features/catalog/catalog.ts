// Katalogo ir automobilio puslapio užrašai bei grupavimas: grynosios funkcijos be React.
import { diffDays, isValidIsoDate } from "@/utils/isoDate";
import { DEFAULT_PICKUP_HOUR, RETURN_BY_HOUR, shortDateLabel } from "@/features/dashboard/today";

// Lietuviška daugiskaita: 1, 21 – pirma forma; 2–9, 22–29 – antra; 0, 10–20, 30 – trečia.
export function pluralLt(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

// DB reikšmės mažosiomis („benzinas“); rodoma kaip makete („Benzinas · Automatinė“).
export const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase("lt-LT") + text.slice(1);

export const freeCarsLabel = (n: number) =>
  `${n} ${pluralLt(n, "laisvas automobilis", "laisvi automobiliai", "laisvų automobilių")}`;

export const carsLabel = (n: number) => `${n} ${pluralLt(n, "automobilis", "automobiliai", "automobilių")}`;

// „už 2 paras“ – galininkas.
export const forDaysLabel = (n: number) => `už ${n} ${pluralLt(n, "parą", "paras", "parų")}`;

// Nuomos parų skaičius pagal datas (paimama nuo 12:00, grąžinama iki 10:00 – viena para per dieną).
export const rentalDays = (dateFrom: string, dateTo: string) =>
  isValidIsoDate(dateFrom) && isValidIsoDate(dateTo) ? Math.max(0, diffDays(dateFrom, dateTo)) : 0;

// „gruod. 12, 12:00 → gruod. 14, 10:00 · kaina už 2 paras“
export function searchDatesLabel(dateFrom: string, dateTo: string): string {
  if (rentalDays(dateFrom, dateTo) === 0) return "";
  const pad = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
  return `${shortDateLabel(dateFrom)}, ${pad(DEFAULT_PICKUP_HOUR)} → ${shortDateLabel(dateTo)}, ${pad(RETURN_BY_HOUR)} · kaina ${forDaysLabel(rentalDays(dateFrom, dateTo))}`;
}

// Miesto vietininkas atgal nuorodai („← 23 automobiliai Vilniuje“).
const LOCATIVE: Record<string, string> = {
  Vilnius: "Vilniuje",
  Kaunas: "Kaune",
  Klaipėda: "Klaipėdoje",
  Šiauliai: "Šiauliuose",
  Panevėžys: "Panevėžyje",
  Alytus: "Alytuje",
  Marijampolė: "Marijampolėje",
  Utena: "Utenoje",
  Mažeikiai: "Mažeikiuose",
  Telšiai: "Telšiuose",
};

export const cityLocative = (city: string) => LOCATIVE[city] ?? city;

// Iš eilės einantys tos pačios vietos automobiliai – viena grupė (sąrašas jau surikiuotas pagal atstumą).
export function groupByLocation<T extends { lokacija: { vietos_id: number } | null }>(cars: T[]) {
  const groups: { vietosId: number | null; cars: T[] }[] = [];
  for (const car of cars) {
    const id = car.lokacija?.vietos_id ?? null;
    const last = groups.at(-1);
    if (last && last.vietosId === id) last.cars.push(car);
    else groups.push({ vietosId: id, cars: [car] });
  }
  return groups;
}
