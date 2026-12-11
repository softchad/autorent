"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L, { type Map as LeafletMap } from "leaflet";
import { FiMinus, FiPlus } from "react-icons/fi";
import { LOCATIONS } from "@/utils/locations";
import { carsLabel } from "@/features/catalog/catalog";

export type LocationStat = { count: number; minPrice: number };

// Miesto „piliulė“: pavadinimas, automobilių skaičius ir mažiausia kaina; stilius – globals.css (.map-pill).
// Aprašas (title) – piliulės HTML viduje: Marker title parinktis po filtravimo neatsinaujina, o ikona keičiama kaskart.
function cityIcon(city: string, title: string, stat: LocationStat, on: boolean) {
  return L.divIcon({
    html: `<div class="map-pill${on ? " on" : ""}" title="${title}"><b>${city}</b><span class="n">· ${stat.count}</span><span class="p">nuo ${stat.minPrice} €</span></div>`,
    className: "map-pill-anchor",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function CenterTracker({ onCenterChange }: { onCenterChange?: (lat: number, lng: number) => void }) {
  useMapEvents({
    moveend: (e) => {
      const c = e.target.getCenter();
      onCenterChange?.(c.lat, c.lng);
    },
  });
  return null;
}

const zoomButton =
  "flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-line-strong bg-s1 text-[16px] text-fg shadow-lg shadow-black/40 transition hover:bg-s2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky";

export default function CarResultsMap({
  stats,
  activeVietosId,
  highlightVietosId,
  onSelectLocation,
  onCenterChange,
  pickup = false,
}: {
  stats: Record<number, LocationStat>;
  // Vieta, pagal kurią filtruojamas sąrašas.
  activeVietosId?: number | null;
  // Sąraše pažymėto automobilio vieta.
  highlightVietosId?: number | null;
  onSelectLocation?: (vietosId: number) => void;
  pickup?: boolean;
  onCenterChange?: (lat: number, lng: number) => void;
}) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const activeLocations = LOCATIONS.filter((l) => stats[l.vietos_id]);
  const markerKey = activeLocations.map((l) => l.vietos_id).join(",");
  // Kuriam žymeklių rinkiniui vaizdas jau pritaikytas; paslėptas (0 dydžio) žemėlapis pritaikomas, kai tampa matomas.
  const fittedKey = useRef<string | null>(null);

  useEffect(() => {
    if (!map || !wrapper.current) return;
    const fit = () => {
      const size = map.getSize();
      if (size.x === 0 || size.y === 0 || fittedKey.current === markerKey) return;
      const points = markerKey ? markerKey.split(",").map((id) => LOCATIONS.find((l) => l.vietos_id === Number(id))!) : [];
      if (points.length === 0) return;
      fittedKey.current = markerKey;
      // Piliulė virš taško ir į šonus siekia ~70 px, todėl paliekamos paraštės (siaurame žemėlapyje – mažesnės);
      // zoomSnap 1 – mastelis sveikasis.
      const side = Math.min(80, Math.round(size.x * 0.1));
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
        paddingTopLeft: [side, 60],
        paddingBottomRight: [side, 30],
        maxZoom: 11,
      });
    };
    fit();
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      fit();
    });
    observer.observe(wrapper.current);
    return () => observer.disconnect();
  }, [map, markerKey]);

  return (
    <div ref={wrapper} className="relative h-full w-full">
      <MapContainer
        ref={setMap}
        center={[55.2, 23.9]}
        zoom={7}
        zoomSnap={1}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={!pickup}
        style={{ height: "100%", width: "100%" }}
      >
        {/* Viešos OpenStreetMap plytelės; tamsus stilius – CSS filtras globals.css. */}
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={18} />
        <CenterTracker onCenterChange={onCenterChange} />
        {activeLocations.map((loc) => {
          const stat = stats[loc.vietos_id];
          const on = activeVietosId === loc.vietos_id || highlightVietosId === loc.vietos_id;
          return (
            <Marker
              key={loc.vietos_id}
              position={[loc.lat, loc.lng]}
              icon={pickup ? L.divIcon({
                html: `<div class="map-pill on"><b>${loc.city}</b></div>`,
                className: "map-pill-anchor",
                iconSize: [0, 0],
                iconAnchor: [0, 0],
              }) : cityIcon(loc.city, `${loc.name}: ${carsLabel(stat.count)} nuo ${stat.minPrice} € / parai`, stat, on)}
              zIndexOffset={on ? 1000 : 0}
              eventHandlers={{
                // Perjungimas – tėvo funkcinėje setState formoje: šis closure gali būti pasenęs.
                click: () => onSelectLocation?.(loc.vietos_id),
              }}
            />
          );
        })}
      </MapContainer>

      <div className="absolute bottom-6 right-6 z-[500] flex flex-col gap-1.5">
        <button type="button" aria-label="Priartinti" className={zoomButton} onClick={() => map?.zoomIn()}>
          <FiPlus aria-hidden />
        </button>
        <button type="button" aria-label="Nutolinti" className={zoomButton} onClick={() => map?.zoomOut()}>
          <FiMinus aria-hidden />
        </button>
      </div>
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-1 right-1 z-[500] rounded bg-page/70 px-1.5 text-[10px] text-dim hover:text-fg"
      >
        © OpenStreetMap
      </a>
    </div>
  );
}
