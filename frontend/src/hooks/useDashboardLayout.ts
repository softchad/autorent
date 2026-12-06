import { useCallback, useEffect, useState } from "react";
import { defaultLayout, reconcileLayout, storageKey, type Layout } from "@/features/dashboard/layout";

// Darbuotojo suvestinės išdėstymas naršyklės localStorage. Kol darbuotojas nežinomas – numatytas pagal pareigas.
export function useDashboardLayout(darbuotojoId: number | undefined, pareigos: string | undefined) {
  const [layout, setLayout] = useState<Layout>(() => defaultLayout(pareigos));
  const [loadedFor, setLoadedFor] = useState<number | null>(null);

  useEffect(() => {
    if (darbuotojoId === undefined) return;
    let saved: unknown = null;
    try {
      const raw = window.localStorage.getItem(storageKey(darbuotojoId));
      saved = raw ? JSON.parse(raw) : null;
    } catch {
      // Sugadintas įrašas – naudojamas numatytas išdėstymas.
    }
    setLayout(reconcileLayout(saved, pareigos));
    setLoadedFor(darbuotojoId);
  }, [darbuotojoId, pareigos]);

  // Įrašoma tik po nuskaitymo, kad numatytas išdėstymas neperrašytų išsaugoto.
  useEffect(() => {
    if (loadedFor === null) return;
    try {
      window.localStorage.setItem(storageKey(loadedFor), JSON.stringify(layout));
    } catch {
      // Pilna ar išjungta saugykla – pakeitimas galioja iki puslapio perkrovimo.
    }
  }, [layout, loadedFor]);

  const reset = useCallback(() => setLayout(defaultLayout(pareigos)), [pareigos]);

  return { layout, update: setLayout, reset };
}
