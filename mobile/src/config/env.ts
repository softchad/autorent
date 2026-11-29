// Android emuliatoriaus adresas, kuriuo pasiekiamas kompiuterio localhost.
const DEV_DEFAULT_API_URL = 'http://10.0.2.2:8000';

// Grąžina sutvarkytą API adresą arba meta klaidą, jei jis netinkamas.
// allowHttp – tik vietinei demonstracijai: sukompiliuota versija emuliatoriuje jungiasi prie
// kompiuterio serverio per http://10.0.2.2:8000. Viešai platinamoje versijoje jis neįjungiamas.
export function resolveApiUrl(
  rawUrl: string | undefined,
  isProduction: boolean,
  allowHttp = false,
): string {
  const url = (rawUrl ?? '').trim().replace(/\/+$/, '');

  if (url === '') {
    if (isProduction) {
      throw new Error('Nenurodytas EXPO_PUBLIC_API_URL.');
    }
    return DEV_DEFAULT_API_URL;
  }

  const isHttps = url.startsWith('https://');
  const isHttp = url.startsWith('http://');

  if (!isHttps && !isHttp) {
    throw new Error(
      'EXPO_PUBLIC_API_URL turi prasidėti http:// arba https://.',
    );
  }

  if (isProduction && !isHttps && !allowHttp) {
    throw new Error(
      'Production versijoje API adresas privalo būti https://.',
    );
  }

  return url;
}

// Šie kintamieji patenka į programėlės kodą, todėl čia negali būti paslapčių.
export const API_URL = resolveApiUrl(
  process.env.EXPO_PUBLIC_API_URL,
  !__DEV__,
  process.env.EXPO_PUBLIC_ALLOW_HTTP_API === '1',
);

export const API_PREFIX = '/api/v1';

// Neprivalomi viešų paslaugų adresai. Priimami tik https adresai; netinkamas ar tuščias reiškia „nesukonfigūruota“.
export function resolveOptionalHttpsUrl(rawUrl: string | undefined): string | null {
  const url = (rawUrl ?? '').trim().replace(/\/+$/, '');
  return url.startsWith('https://') ? url : null;
}

// Maršrutų paslauga (OSRM formato API). Be jos maršrutas nebraižomas – siūloma atidaryti išorinę navigaciją.
export const ROUTING_URL = resolveOptionalHttpsUrl(process.env.EXPO_PUBLIC_ROUTING_URL);
// Kitos žemėlapio plytelės vietoje numatytųjų (žr. features/map/mapHtml.ts). Naudojamos tik kartu su netuščia autoryste.
export const MAP_TILES_URL = resolveOptionalHttpsUrl(process.env.EXPO_PUBLIC_MAP_TILES_URL) ?? undefined;
// Pasirinktinių plytelių autorystė; rodoma kaip paprastas tekstas.
export const MAP_TILES_ATTRIBUTION = (process.env.EXPO_PUBLIC_MAP_TILES_ATTRIBUTION ?? '').trim() || undefined;

// Tik vietinei demonstracijai: fiksuota kliento vieta „platuma,ilguma“ (pvz. kolegija). Su ja maršrutas visada
// braižomas nuo šio taško, neklausiant leidimo ir neskaitant GPS. Viešai platinamoje versijoje nenustatoma.
export function resolveDemoUserLocation(raw: string | undefined): { lat: number; lng: number } | null {
  const parts = (raw ?? '').split(',').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => !/^-?\d+(\.\d+)?$/.test(part))) {
    return null;
  }
  const [lat, lng] = parts.map(Number);
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 ? { lat, lng } : null;
}

export const DEMO_USER_LOCATION = resolveDemoUserLocation(process.env.EXPO_PUBLIC_DEMO_USER_LOCATION);
