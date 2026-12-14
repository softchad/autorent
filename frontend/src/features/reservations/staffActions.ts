// Tie patys etapai kaip serverio STAFF_CANCELLABLE_STAGES (reservation_lifecycle.py).
// „Nepatvirtinta laiku“ įtraukta, kad darbuotojas galėtų atlaisvinti automobilį.
const STAFF_CANCELLABLE = new Set(["laukia_patvirtinimo", "patvirtinta", "nepatvirtinta_laiku"]);

export function staffCanCancel(etapas: string): boolean {
  return STAFF_CANCELLABLE.has(etapas);
}
