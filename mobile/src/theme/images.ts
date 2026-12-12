import { ImageSourcePropType } from 'react-native';

export const brandImages = {
  onboarding: require('../../assets/brand/onboarding.jpg') as ImageSourcePropType,
};

// Sulietas žemėlapio vaizdas (maršrutas Vilniuje), rodomas vietoje žemėlapio, kai nėra interneto.
export const mapImages = {
  offline: require('../../assets/map-offline.png') as ImageSourcePropType,
};

// Iliustracinės nuotraukos pagal markę, ne konkretaus automobilio: vaizdas iš šono permatomu fonu, visos vienodo dydžio ir mastelio.
const BRAND_PHOTOS: Record<string, ImageSourcePropType> = {
  audi: require('../../assets/cars/audi.webp'),
  bmw: require('../../assets/cars/bmw.webp'),
  ford: require('../../assets/cars/ford.webp'),
  honda: require('../../assets/cars/honda.webp'),
  mercedes: require('../../assets/cars/mercedes.webp'),
  nissan: require('../../assets/cars/nissan.webp'),
  skoda: require('../../assets/cars/skoda.webp'),
  tesla: require('../../assets/cars/tesla.webp'),
  toyota: require('../../assets/cars/toyota.webp'),
  volkswagen: require('../../assets/cars/volkswagen.webp'),
};

// Kraštinių santykis, kad rodant nuotrauką nereikėtų spėlioti aukščio.
export const CAR_PHOTO_RATIO = 1560 / 600;

// Kai markė savo nuotraukos neturi: iškirptas automobilis iš svetainės pradinio puslapio.
const FALLBACK_PHOTO: ImageSourcePropType =
  require('../../assets/cars/fallback.webp');

const PLAIN_LETTERS: Record<string, string> = {
  ą: 'a',
  č: 'c',
  ę: 'e',
  ė: 'e',
  į: 'i',
  š: 's',
  ų: 'u',
  ū: 'u',
  ž: 'z',
};

// „Škoda“ → „skoda“, „Mercedes-Benz“ → „mercedes“.
export function brandKey(brand: string): string {
  const plain = [...brand.trim().toLowerCase()]
    .map((letter) => PLAIN_LETTERS[letter] ?? letter)
    .join('');

  return plain.split(/[\s-]/)[0];
}

export function getCarPhoto(brand: string): ImageSourcePropType {
  return BRAND_PHOTOS[brandKey(brand)] ?? FALLBACK_PHOTO;
}

export function hasOwnCarPhoto(brand: string): boolean {
  return brandKey(brand) in BRAND_PHOTOS;
}