"use client";

import { MapContainer, Marker, Popup } from "react-leaflet";
import { LatLngExpression } from "leaflet";
import { useEffect, useState, useRef } from "react";
import { useGeoCodeMutation } from "@/store/autorentApi";
import { LOCATIONS } from "@/utils/locations";
import { carsLabel } from "@/features/catalog/catalog";
import DarkMapLayer, { garageIcon } from "@/features/map/DarkMapLayer";

// Koordinačių talpykla — neleidžia to paties adreso geokuoduoti kelis kartus
const coordCache = new Map<string, LatLngExpression>();

type Automobilis = {
  automobilio_id: number;
  marke: string;
  modelis: string;
  numeris: string;
  lokacija: {
    vietos_id?: number;
    pavadinimas: string;
    adresas: string;
    miestas?: string;
    latitude?: number;
    longitude?: number;
  } | null;
};

type AutoWithCoords = Automobilis & { coords: LatLngExpression | null };

// Tame pačiame taške stovintys automobiliai rodomi vienu garažo žymekliu, kitaip pasiekiamas būtų tik viršutinis.
function groupByPlace(cars: AutoWithCoords[]) {
  const groups = new Map<string, { key: string; coords: LatLngExpression; cars: AutoWithCoords[] }>();
  for (const car of cars) {
    if (!car.coords) continue;
    const key = String(car.coords);
    const group = groups.get(key);
    if (group) group.cars.push(car);
    else groups.set(key, { key, coords: car.coords, cars: [car] });
  }
  return [...groups.values()];
}

type MapComponentProps = { cars: Automobilis[] };

// Eilės tvarka rodomi "kraunama" tekstai, kol vyksta geokodavimas - sąrašas pastovus, tad laikomas MODULIO, ne komponento, lygmeniu (kitaip būtų nereikalingai perkuriamas kiekviename render'e, IR eslint laikytų jį "pasikeičiančia" useEffect priklausomybe).
const LOADING_MESSAGES = [
  "Gaunami automobilių adresai...",
  "Siunčiama užklausa į geocoding servisą...",
  "Konvertuojami adresai į koordinates...",
  "Tikrinamas koordinačių tikslumas...",
  "Paruošiami žymekliai žemėlapiui...",
  "Apskaičiuojamos žymeklių pozicijos...",
  "Įkeliami žemėlapio sluoksniai...",
  "Sinchronizuojami duomenys su žemėlapiu...",
  "Baigiamas žymeklių kėlimas...",
];

// Rodo automobilius žemėlapyje - jei DB jau turi koordinates, naudoja jas iš karto; jei ne, geokoduoja adresą (talpykla aukščiau neleidžia to paties adreso geokoduoti pakartotinai) ir rodo progreso pranešimus, kol laukiama atsakymų.
export default function MapComponent({ cars }: MapComponentProps) {

  const [carsWithCoords, setCarsWithCoords] = useState<AutoWithCoords[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
  const msgIndexRef = useRef(0);
  const [geoCode] = useGeoCodeMutation();

  useEffect(() => {
    if (!cars.length) {
      setCarsWithCoords([]);
      return;
    }

    const needGeocode: Automobilis[] = [];
    const withCoords: AutoWithCoords[] = [];

    cars.forEach((car) => {
      const loc = car.lokacija;
      const known = LOCATIONS.find((place) => place.vietos_id === loc?.vietos_id && place.address === loc?.adresas);
      if (known) {
        withCoords.push({ ...car, coords: [known.lat, known.lng] });
      } else if (loc?.latitude && loc?.longitude) {
        withCoords.push({ ...car, coords: [loc.latitude, loc.longitude] });
      } else if (loc?.adresas) {
        const cached = coordCache.get(loc.adresas);
        if (cached) {
          withCoords.push({ ...car, coords: cached });
        } else {
          needGeocode.push(car);
        }
      }
    });

    setCarsWithCoords(withCoords);

    if (!needGeocode.length) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    msgIndexRef.current = 0;
    setLoadingMsg(LOADING_MESSAGES[0]);
    const interval = setInterval(() => {
      msgIndexRef.current = (msgIndexRef.current + 1) % LOADING_MESSAGES.length;
      setLoadingMsg(LOADING_MESSAGES[msgIndexRef.current]);
    }, 2000);

    let completed = 0;
    let cancelled = false;

    // Kiekvienas automobilis pridedamas prie žemėlapio iškart, kai jam atsako
    // geokodavimas — nereikia laukti, kol atsakys visi
    needGeocode.forEach(async (car) => {
      const adresas = car.lokacija!.adresas;
      let coords: LatLngExpression | null = null;
      try {
        const { lat, lng } = await geoCode({
          geocodeRequest: { adresas },
        }).unwrap();
        coords = lat && lng ? [lat, lng] : null;
        if (coords) coordCache.set(adresas, coords);
      } catch (e) {
        console.warn("Geocode failed:", adresas, e);
      }

      if (cancelled) return;
      setCarsWithCoords((prev) => [...prev, { ...car, coords }]);

      completed++;
      if (completed === needGeocode.length) {
        clearInterval(interval);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // geoCode mutation reference kinta kiekviename render'e — jos nereikia čia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cars]);

  const groups = groupByPlace(carsWithCoords);

  return (
    <div className="relative z-0 p-4 mt-6 h-[500px]">
      {isLoading && (
        <div className="absolute inset-4 z-[1000] flex items-center justify-center bg-black/30 backdrop-blur-sm rounded-lg pointer-events-none">
          <div className="flex flex-col items-center gap-2">
            <div className="w-7 h-7 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-white/80">{loadingMsg}</span>
          </div>
        </div>
      )}
      <MapContainer
        center={[55.1694, 23.8813]}
        zoom={7}
        maxZoom={18}
        className="h-full w-full"
        scrollWheelZoom
      >
        <DarkMapLayer />

        {groups.map(({ key, coords, cars: groupCars }) => {
          const place = groupCars[0].lokacija;
          return (
            <Marker key={key} position={coords} icon={garageIcon} title={`${place?.adresas ?? ""} · ${carsLabel(groupCars.length)}`}>
              <Popup>
                <strong>{place?.adresas}</strong>
                <div className="mb-1 text-muted">
                  {place?.miestas ? `${place.miestas} · ` : ""}
                  {carsLabel(groupCars.length)}
                </div>
                <ul className="max-h-40 overflow-y-auto">
                  {groupCars.map((car) => (
                    <li key={car.automobilio_id} className="flex justify-between gap-4 py-0.5">
                      <span>
                        {car.marke} {car.modelis}
                      </span>
                      <span className="text-muted">{car.numeris}</span>
                    </li>
                  ))}
                </ul>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
