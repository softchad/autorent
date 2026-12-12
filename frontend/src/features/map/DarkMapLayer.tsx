"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { StyleSpecification } from "maplibre-gl";
import "@maplibre/maplibre-gl-leaflet";
import { GARAGE_PIN_ANCHOR, GARAGE_PIN_SIZE, garagePinHtml, MAP_ATTRIBUTION, mapStyle } from "./mapStyle";

const FALLBACK_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const FALLBACK_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

// Bendras garažo žymeklis (išvaizda – globals.css .garage-pin).
export const garageIcon = L.divIcon({
  html: garagePinHtml,
  className: "garage-pin-anchor",
  iconSize: GARAGE_PIN_SIZE,
  iconAnchor: GARAGE_PIN_ANCHOR,
  popupAnchor: [0, -20],
});

// Tikrinama iš anksto: MapLibre be WebGL meta klaidą jau pridėjus sluoksnį ir jo nebepavyktų tvarkingai pašalinti.
function hasWebGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

// Tamsus vektorinis žemėlapis. Jei naršyklė neturi WebGL arba nepasiekiamas OpenFreeMap, rodomos OpenStreetMap plytelės su CSS filtru.
export default function DarkMapLayer() {
  const map = useMap();

  useEffect(() => {
    let layer: L.Layer | null = null;
    let disposed = false;

    const showFallback = () => {
      if (disposed) return;
      layer?.remove();
      layer = L.tileLayer(FALLBACK_URL, { maxZoom: 19, className: "map-fallback-tiles", attribution: FALLBACK_ATTRIBUTION }).addTo(map);
    };

    if (hasWebGl()) {
      const vector = L.maplibreGL({
        style: mapStyle as unknown as StyleSpecification,
        attributionControl: { customAttribution: MAP_ATTRIBUTION },
      });
      layer = vector;
      vector.addTo(map);
      const gl = vector.getMaplibreMap();
      let ready = false;
      gl.once("load", () => {
        ready = true;
      });
      gl.on("error", () => {
        // Pavienė klaida jau veikiančiame žemėlapyje jo nekeičia. Sluoksnis keičiamas ne pačiame MapLibre įvykyje.
        if (ready) return;
        ready = true;
        setTimeout(showFallback, 0);
      });
    } else {
      showFallback();
    }

    return () => {
      disposed = true;
      layer?.remove();
    };
  }, [map]);

  return null;
}
