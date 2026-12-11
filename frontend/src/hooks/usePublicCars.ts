"use client";

import { useCallback, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type PublicCar = {
  automobilio_id: number;
  marke: string;
  modelis: string;
  metai: number;
  spalva: string;
  kebulo_tipas: string;
  pavaru_deze: string;
  variklio_turis: number;
  galia_kw: number;
  kuro_tipas: string;
  rida: number;
  sedimos_vietos: number;
  klimato_kontrole: boolean;
  navigacija: boolean;
  kaina_parai: number;
  automobilio_statusas: string;
  lokacija: {
    vietos_id: number;
    pavadinimas: string;
    adresas: string;
    miestas: string;
  } | null;
  // Užpildoma tik kai užklausoje nurodytas datų intervalas - žr. usePublicCars.
  laisvas_pasirinktu_laikotarpiu?: boolean | null;
};

export type DateRange = {
  dateFrom?: string;
  dateTo?: string;
};

// Grąžina tuščią eilutę, jei datos nepilnos - galima klausti laisvumo TIK kai yra ABI datos, pusė intervalo backend'ui nieko nereikštų.
function buildDateParams(range?: DateRange): string {
  if (!range?.dateFrom || !range?.dateTo) return "";
  const params = new URLSearchParams({ date_from: range.dateFrom, date_to: range.dateTo });
  return `?${params.toString()}`;
}

// Visų laisvų automobilių sąrašas iš /public/cars - parkas kol kas nedidelis, tad filtravimas/rikiavimas vyksta kliento pusėje po VIENO užklausimo, o ne per kiekvieną filtro paspaudimą; datų intervalui pasikeitus sąrašas užklausiamas IŠ NAUJO, nes laisvumas tam laikotarpiui tikrinamas realiai serveryje.
export function usePublicCars(range?: DateRange) {
  const [cars, setCars] = useState<PublicCar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { dateFrom, dateTo } = range ?? {};

  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    fetch(`${API}/api/v1/public/cars${buildDateParams({ dateFrom, dateTo })}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`status ${res.status}`);
        return res.json();
      })
      .then((data: PublicCar[]) => {
        if (controller.signal.aborted) return;
        setCars(data);
        setError(null);
      })
      .catch((e) => {
        if (controller.signal.aborted || e.name === "AbortError") return;
        // Ankstesnio intervalo sąrašas nebetinka – kitaip jis būtų rodomas kaip šio intervalo rezultatas.
        setCars([]);
        setError("Nepavyko įkelti automobilių sąrašo.");
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [dateFrom, dateTo, revision]);

  return { cars, isLoading, error, refresh };
}

export function usePublicCar(id: number) {
  const [car, setCar] = useState<PublicCar | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setNotFound(false);
    setError(null);
    fetch(`${API}/api/v1/public/cars/${id}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) {
          if (!controller.signal.aborted) setNotFound(true);
          return null;
        }
        if (!res.ok) {
          // Likusios ne-404 klaidos (pvz. 400 - netinkamas datų intervalas) NĖRA "automobilio nėra" - jas rodome kaip "error", ne "notFound", kad vartotojas nepamatytų klaidinančio "puslapis nerastas".
          const body = await res.json().catch(() => null);
          throw new Error(body?.detail ?? `Klaida (${res.status})`);
        }
        return res.json();
      })
      .then((data: PublicCar | null) => {
        if (!controller.signal.aborted && data) setCar(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted && e.name !== "AbortError") setError(e.message ?? "Nepavyko įkelti automobilio duomenų.");
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });

    return () => controller.abort();
  }, [id, revision]);

  return { car, isLoading, notFound, error, refresh };
}
