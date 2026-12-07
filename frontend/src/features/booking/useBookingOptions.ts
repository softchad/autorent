import { useEffect, useState } from "react";
import { fetchBookingRules, fetchExtras } from "@/api/booking";
import type { BookingRulesOut, ExtraOut } from "@/store/autorentApi";
import { earliestPickupHour } from "./bookingDraft";
import { bookingFromSearch, selectionExpired, type BookingSearch } from "./bookingSearch";
import { EMPTY_SELECTION, type Selection } from "./calendarLogic";

import { bookingRulesRefreshDelay, bookingRulesRetryDelay } from "./vilniusTime";

type Options = { rules: BookingRulesOut; extras: ExtraOut[] };

export function useBookingOptions(carId: number, initialSearch: BookingSearch) {
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION);
  const [hour, setHour] = useState<number | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchBookingRules(controller.signal), fetchExtras(controller.signal)])
      .then(([rules, availableExtras]) => {
        if (controller.signal.aborted) return;
        const codes = new Set(availableExtras.map((extra) => extra.kodas));
        const { draft, error: invalidSearch } = bookingFromSearch(carId, initialSearch, rules, codes);
        setSelection(draft ? { from: draft.from, to: draft.to } : EMPTY_SELECTION);
        setHour(draft?.pickupHour ?? null);
        setExtras(draft?.extras ?? []);
        setNotice(invalidSearch);
        setOptions({ rules, extras: availableExtras });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
        controller.abort();
      });
    return () => controller.abort();
  }, [carId, initialSearch, retry]);

  const rules = options?.rules;
  const optionsReady = rules !== undefined;
  useEffect(() => {
    if (!optionsReady) return;
    // Paėmimo ribą nustato serveris, kad įrenginio laikrodis jos nepakeistų.
    let request: AbortController | undefined;
    let timer: number;
    let retryKey: string | undefined;
    let retries = 0;
    function schedule(delay = bookingRulesRefreshDelay(Date.now())) {
      timer = window.setTimeout(updateRules, delay);
    }

    async function updateRules() {
      window.clearTimeout(timer);
      request?.abort();
      const currentRequest = new AbortController();
      request = currentRequest;
      let retryDelay: number | null = null;
      try {
        const nextRules = await fetchBookingRules(currentRequest.signal);
        if (currentRequest.signal.aborted) return;
        setOptions((current) => current && { ...current, rules: nextRules });
        const key = `${nextRules.siandien}:${nextRules.siandien_paemimas_nuo_val}`;
        if (key !== retryKey) {
          retryKey = key;
          retries = 0;
        }
        retryDelay = bookingRulesRetryDelay(Date.now(), nextRules.siandien, nextRules.siandien_paemimas_nuo_val, retries);
      } catch {
        // Nepavykus atnaujinti taisyklių, kitas bandymas lieka suplanuotas.
      } finally {
        if (!currentRequest.signal.aborted) {
          if (retryDelay === null) schedule();
          else {
            retries += 1;
            schedule(retryDelay);
          }
        }
      }
    }

    schedule();
    window.addEventListener("focus", updateRules);
    return () => {
      request?.abort();
      window.clearTimeout(timer);
      window.removeEventListener("focus", updateRules);
    };
  }, [optionsReady]);

  const expired = rules && selectionExpired(selection, rules);
  const activeSelection = expired ? EMPTY_SELECTION : selection;
  const earliest = rules ? earliestPickupHour(activeSelection.from, rules) : null;
  const pickupHour = rules && earliest !== null
    ? Math.min(rules.paemimas_iki_val, Math.max(earliest, hour ?? earliest)) : null;
  const draft = activeSelection.from && activeSelection.to && pickupHour !== null
    ? { carId, from: activeSelection.from, to: activeSelection.to, pickupHour, extras }
    : null;

  return {
    rules,
    availableExtras: options?.extras ?? [],
    error,
    retry: () => { setError(false); setRetry(retry + 1); },
    selection: activeSelection,
    changeSelection: (next: Selection) => { setSelection(next); setNotice(null); },
    pickupHour,
    changeHour: setHour,
    extras,
    changeExtras: setExtras,
    draft,
    notice: expired ? "Pasirinktas paėmimo laikas nebegalimas. Pasirinkite naujas datas." : notice,
  };
}
