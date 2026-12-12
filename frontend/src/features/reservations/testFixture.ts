import type { CustomerReservation } from "@/hooks/useCustomerReservations";

export function makeReservation(overrides: Partial<CustomerReservation> = {}): CustomerReservation {
  return {
    rezervacijos_id: 501,
    automobilio_id: 12,
    marke: 'Toyota',
    modelis: 'Corolla',
    rezervacijos_pradzia: '2026-12-01',
    rezervacijos_pabaiga: '2026-12-05',
    busena: 'laukia',
    dienu_skaicius: 4,
    kaina_parai: 45,
    viso_kaina: 228,
    paemimo_valanda: 14,
    salygu_versija: '2026-11-24',
    paslaugos: [{ kodas: 'pilna_apsauga', pavadinimas: 'Pilna apsauga', kaina_parai: 12, suma: 48 }],
    etapas: 'laukia_patvirtinimo',
    veiksmai: ['atsaukti', 'perziureti', 'rasyti_pagalbai'],
    atsaukimas: { lankstus: false, nemokamai: true, mokestis: 0, nemokamai_iki: '2026-11-29T12:00:00Z' },
    atsaukimo_tipas: null,
    atsaukimo_mokestis: null,
    ...overrides,
  };
}
