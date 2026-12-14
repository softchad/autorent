import { hoursUntilVilnius, vilniusDateOf } from "@/features/booking/vilniusTime";

// "YYYY-MM-DD" -> "DD.MM.YYYY" - "slice(0, 10)" nukerpa galimą laiko dalį ("YYYY-MM-DDTHH:mm:ss"), kad funkcija saugiai veiktų ir su pilnu datetime string'u, ne vien tyra data.
export function formatLt(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

// Lokali data kaip "YYYY-MM-DD" (NE toISOString, kuri pakeistų datą pagal UTC
// laiko zoną prie vidurnakčio).
export function localISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Paskutinė paėmimo valanda Vilniaus laiku; atitinka PICKUP_TO_HOUR serverio booking_rules.py.
const LAST_PICKUP_HOUR = 18;

// Numatytasis vienos paros intervalas - naudojamas visur, kur datos laukas niekada neturi likti
// tuščias/neaiškus (paieškos juosta, rezervacijos kūrimas automobilio puslapyje). Pradedamas šiandien,
// o praėjus paskutinei paėmimo valandai - rytoj, nes šiandien automobilio paimti nebegalima.
export function defaultDateRange(nowMs = Date.now()): { dateFrom: string; dateTo: string } {
  const today = vilniusDateOf(nowMs);
  const dateFrom = hoursUntilVilnius(today, LAST_PICKUP_HOUR, nowMs) > 0 ? today : nextDay(today);
  return { dateFrom, dateTo: nextDay(dateFrom) };
}

// "YYYY-MM-DD" + 1 diena - "T00:00:00" priverčia LOKALŲ (ne UTC) datos skaitymą, kad data niekada "nepaslystų" į ankstesnę/kitą dieną priklausomai nuo vartotojo laiko juostos; naudojama, kai "nuo" data paslenkama į priekį ir "iki" reikia automatiškai pastumti bent viena diena vėliau.
export function nextDay(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + 1);
  return localISO(d);
}
