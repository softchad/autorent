import type { PublicCar } from "@/hooks/usePublicCars";

// Kiekvienai markei, kurią realiai turime DB, priskirta iškirpta modelio nuotrauka iš šono permatomu fonu (visos 1560×600, vienodo mastelio, ratai ant tos pačios linijos); "marke" yra laisvas tekstinis laukas (žr. useCarsData.ts), tad "Skoda" IR "Škoda" abu įrašyti sąmoningai - darbuotojas gali surašyti bet kurį variantą.
const BRAND_PHOTOS: Record<string, string> = {
  "Toyota": "/images/brands/toyota-corolla.webp",
  "Volkswagen": "/images/brands/vw-golf.webp",
  "BMW": "/images/brands/bmw-x5.webp",
  "Mercedes-Benz": "/images/brands/mercedes-e-class.webp",
  "Audi": "/images/brands/audi-a4.webp",
  "Ford": "/images/brands/ford-focus.webp",
  "Tesla": "/images/brands/tesla-model-3.webp",
  "Honda": "/images/brands/honda-civic.webp",
  "Nissan": "/images/brands/nissan-qashqai.webp",
  "Skoda": "/images/brands/skoda-superb.webp",
  "Škoda": "/images/brands/skoda-superb.webp",
};

// Rodoma, kai markė neturi savo nuotraukos arba nuotraukos nepavyko įkelti: tas pats automobilis kaip pradiniame puslapyje (fleet/hero-dark-car.jpg), tik iškirptas.
export const FALLBACK_PHOTO = "/images/brands/hero-dark-car-cutout.webp";

export function getCarPhoto(car: Pick<PublicCar, "marke">): string {
  return BRAND_PHOTOS[car.marke] ?? FALLBACK_PHOTO;
}
