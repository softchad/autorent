"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type CustomerReservation = {
  rezervacijos_id: number;
  automobilio_id: number;
  marke: string;
  modelis: string;
  rezervacijos_pradzia: string;
  rezervacijos_pabaiga: string;
  busena: string;
  dienu_skaicius: number;
  kaina_parai: number;
  viso_kaina: number;
};

// Prisijungusio kliento rezervacijų sąrašas "Mano nuomos" sekcijai paskyros puslapyje.
export function useCustomerReservations(token: string | null) {
  const active = useRef(token);
  active.current = token;
  const [owner, setOwner] = useState<string | null>(null);
  const [reservations, setReservations] = useState<CustomerReservation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Kraunama vieną kartą prisijungus (žr. useEffect žemiau); "refresh" IR grąžinamas, kad kviečiantis komponentas galėtų jį rankiniu būdu iškviesti iš naujo, kai reikia.
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) {
      setReservations([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/customer/reservations`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data: CustomerReservation[] = await res.json();
      if (signal?.aborted || active.current !== token) return;
      setOwner(token);
      setReservations(data);
      setError(null);
    } catch (e) {
      if ((e as { name?: string })?.name !== "AbortError") {
        setError("Nepavyko įkelti rezervacijų.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  return { reservations: owner === token ? reservations : [], isLoading, error, refresh };
}
