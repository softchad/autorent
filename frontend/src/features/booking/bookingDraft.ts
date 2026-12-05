import type { QuoteOut } from '@/store/autorentApi';
import { diffDays, isBefore, isValidIsoDate } from '@/utils/isoDate';
import { EMPTY_SELECTION, type Selection } from './calendarLogic';

// Kliento pasirinkimai, kuriuos datų ekranas perduoda patvirtinimo ekranui.
export type BookingDraft = {
  carId: number;
  from: string;
  to: string;
  pickupHour: number;
  extras: string[];
};

// Paslaugos pažymėjimas / atžymėjimas; grąžina naują sąrašą.
export function toggleExtra(selected: string[], code: string): string[] {
  return selected.includes(code) ? selected.filter((item) => item !== code) : [...selected, code];
}

// Paėmimo valandų pasirinkimai pagal serverio taisykles, pvz. 12…18.
export function pickupHours(fromHour: number, toHour: number): number[] {
  const hours: number[] = [];
  for (let hour = fromHour; hour <= toHour; hour += 1) {
    hours.push(hour);
  }
  return hours;
}

// Tęsti galima tik turint pilną laikotarpį ir serverio patvirtintą kainą laisvam automobiliui.
export function canContinue(selection: Selection, price: { status: 'idle' | 'loading' | 'ready' | 'error'; quote: Pick<QuoteOut, 'laisvas'> | null }): boolean {
  return Boolean(selection.from && selection.to && price.status === 'ready' && price.quote?.laisvas);
}

// Laikotarpis, atkeliavęs iš katalogo paieškos. Priimamas tik jei datos tinkamos, ne praeityje
// ir trukmė telpa į nuomos ribas; kitu atveju klientas datas renkasi kalendoriuje pats.
export function selectionFromSearch(
  from: string | undefined,
  to: string | undefined,
  rules: { siandien: string; min_paru: number; max_paru: number },
): Selection {
  if (!from || !to || !isValidIsoDate(from) || !isValidIsoDate(to) || isBefore(from, rules.siandien)) {
    return EMPTY_SELECTION;
  }
  const days = diffDays(from, to);
  if (days < rules.min_paru || days > rules.max_paru) {
    return EMPTY_SELECTION;
  }
  return { from, to };
}

// Maršruto parametrai yra tekstai, todėl juodraštis verčiamas į tekstus ir atgal.
export function draftToParams(draft: BookingDraft): Record<string, string> {
  return {
    carId: String(draft.carId),
    from: draft.from,
    to: draft.to,
    pickupHour: String(draft.pickupHour),
    extras: draft.extras.join(','),
  };
}

// Serveris priima ne daugiau kaip 10 paslaugų.
export const MAX_DRAFT_EXTRAS = 10;

// Struktūrinė patikra be serverio taisyklių: saugus teigiamas ID, egzistuojančios datos (from < to),
// sveika valanda, iki 10 netuščių nesikartojančių paslaugų. Pakartotas parametras (masyvas) nepriimamas.
export function draftFromParams(params: Partial<Record<string, string | string[]>>): BookingDraft | null {
  const text = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : null);
  const [carText, from, to, hourText] = ['carId', 'from', 'to', 'pickupHour'].map(text);
  // Tuščias paslaugų parametras maršrute gali būti praleistas – tai reiškia „be paslaugų“.
  const extrasText = params.extras === undefined ? '' : text('extras');
  if (carText === null || from === null || to === null || hourText === null || extrasText === null) {
    return null;
  }
  const carId = /^[1-9]\d*$/.test(carText) ? Number(carText) : Number.NaN;
  const pickupHour = /^\d{1,2}$/.test(hourText) ? Number(hourText) : Number.NaN;
  if (!Number.isSafeInteger(carId) || !Number.isInteger(pickupHour)) {
    return null;
  }
  if (!isValidIsoDate(from) || !isValidIsoDate(to) || !isBefore(from, to)) {
    return null;
  }
  const extras = extrasText === '' ? [] : extrasText.split(',');
  if (extras.length > MAX_DRAFT_EXTRAS || extras.includes('') || new Set(extras).size !== extras.length) {
    return null;
  }
  return { carId, from, to, pickupHour, extras };
}

type PickupRules = { siandien: string; paemimas_nuo_val: number; siandien_paemimas_nuo_val?: number | null };

// Ankstyviausia paėmimo valanda pasirinktai pradžios dienai: šiandien – pirmoji dar nepraėjusi (pagal serverį),
// kitomis dienomis – įprasta pradžia. null – šią dieną paimti automobilio nebegalima.
export function earliestPickupHour(from: string | null, rules: PickupRules): number | null {
  if (from === rules.siandien && rules.siandien_paemimas_nuo_val !== undefined) {
    return rules.siandien_paemimas_nuo_val;
  }
  return rules.paemimas_nuo_val;
}

// Patikra pagal serverio taisykles; kviečiama gavus jas, prieš kuriant laikymą.
export function draftMatchesRules(
  draft: BookingDraft,
  rules: PickupRules & { min_paru: number; max_paru: number; paemimas_iki_val: number },
): boolean {
  const days = diffDays(draft.from, draft.to);
  const earliest = earliestPickupHour(draft.from, rules);
  return (
    !isBefore(draft.from, rules.siandien) &&
    days >= rules.min_paru &&
    days <= rules.max_paru &&
    earliest !== null &&
    draft.pickupHour >= earliest &&
    draft.pickupHour <= rules.paemimas_iki_val
  );
}
