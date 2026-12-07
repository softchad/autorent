import { draftFromParams, draftMatchesRules, draftToParams, earliestPickupHour, type BookingDraft } from "./bookingDraft";
import type { Selection } from "./calendarLogic";
import type { BookingRulesOut } from "@/store/autorentApi";

export type BookingSearch = Partial<Record<"dateFrom" | "dateTo" | "valanda" | "paslaugos", string | string[]>>;

export function bookingFromSearch(carId: number, search: BookingSearch, rules: BookingRulesOut, availableCodes?: ReadonlySet<string>) {
  const { dateFrom, dateTo, valanda, paslaugos } = search;
  if ([dateFrom, dateTo, valanda, paslaugos].every((value) => value === undefined)) {
    return { draft: null, error: null };
  }

  const earliest = earliestPickupHour(typeof dateFrom === "string" ? dateFrom : null, rules);
  const draft = draftFromParams({
    carId: String(carId),
    from: dateFrom,
    to: dateTo,
    pickupHour: valanda ?? String(earliest ?? rules.paemimas_nuo_val),
    extras: paslaugos,
  });

  if (!draft) return { draft: null, error: "Nuorodoje nurodytas netinkamas nuomos pasirinkimas." };
  if (earliest === null) return { draft: null, error: "Šiandien automobilio paimti nebegalima." };
  if (!draftMatchesRules(draft, rules) || Number(draft.to.slice(0, 4)) > Number(rules.siandien.slice(0, 4)) + 2) {
    return { draft: null, error: "Nuorodoje nurodytos datos arba paėmimo valanda neatitinka nuomos taisyklių." };
  }
  const extras = availableCodes ? draft.extras.filter((code) => availableCodes.has(code)) : draft.extras;
  return {
    draft: { ...draft, extras },
    error: extras.length !== draft.extras.length ? "Kai kurios nuorodoje nurodytos paslaugos nebesiūlomos." : null,
  };
}

export function selectionExpired(selection: Selection, rules: BookingRulesOut): boolean {
  const { from } = selection;
  return from !== null && (from < rules.siandien || earliestPickupHour(from, rules) === null);
}

export function bookingSearchParams(draft: BookingDraft | null, location?: string) {
  const params = new URLSearchParams();
  if (location) params.set("location", location);
  if (draft) {
    const { from, to, pickupHour, extras } = draftToParams(draft);
    params.set("dateFrom", from);
    params.set("dateTo", to);
    params.set("valanda", pickupHour);
    if (extras) params.set("paslaugos", extras);
  }
  return params;
}
