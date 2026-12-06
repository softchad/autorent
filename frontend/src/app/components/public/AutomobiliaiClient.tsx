"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { clsx } from "clsx";
import { FiChevronDown, FiList, FiMap, FiSlash, FiX } from "react-icons/fi";
import PublicHeader from "./PublicHeader";
import { SearchValue } from "./SearchForm";
import { usePublicCars, PublicCar } from "@/hooks/usePublicCars";
import { getCarPhoto } from "@/utils/carPhoto";
import { LOCATIONS, distanceKm } from "@/utils/locations";
import { defaultDateRange } from "@/utils/formatLt";
import { buildAutomobiliaiHref } from "@/utils/publicSearch";
import { DEFAULT_PICKUP_HOUR } from "@/features/dashboard/today";
import { capitalize, forDaysLabel, freeCarsLabel, groupByLocation, rentalDays, searchDatesLabel } from "@/features/catalog/catalog";

const CarResultsMap = dynamic(() => import("./CarResultsMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted">Kraunamas žemėlapis...</div>
  ),
});

type SortKey = "recommended" | "kaina_asc" | "closest" | "quality";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Rekomenduojama" },
  { value: "kaina_asc", label: "Pigiausi pirma" },
  { value: "closest", label: "Arčiausiai žemėlapyje" },
  { value: "quality", label: "Naujausi pirma" },
];

const DEFAULT_CENTER = { lat: 55.2, lng: 23.9 };

const chipBase =
  "flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky";
const chipClass = (on: boolean) =>
  clsx(chipBase, on ? "border-sky bg-sky/[0.08] text-sky" : "border-line bg-s1 text-fg-soft hover:border-line-strong hover:text-fg");
const panelClass =
  "z-50 mt-2 rounded-xl border border-line bg-s1 p-2 shadow-2xl shadow-black/40 origin-top transition duration-150 ease-out focus:outline-none data-[closed]:scale-95 data-[closed]:opacity-0";
const optionClass = (on: boolean) =>
  clsx("w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] transition", on ? "bg-sky/[0.08] text-sky" : "text-fg-soft hover:bg-s2 hover:text-fg");

const pickupAddress = (vietosId: number | null | undefined) => {
  const loc = LOCATIONS.find((l) => l.vietos_id === vietosId);
  return loc ? loc.address.split(",")[0] : "";
};

// Filtro „lustas“ su išskleidžiamu langeliu.
function ChipPopover({ label, on, children, wide }: { label: ReactNode; on: boolean; children: (close: () => void) => ReactNode; wide?: boolean }) {
  return (
    <Popover className="shrink-0">
      <PopoverButton className={chipClass(on)}>
        {label}
        <FiChevronDown className="text-[12px]" aria-hidden />
      </PopoverButton>
      <PopoverPanel transition anchor="bottom start" className={clsx(panelClass, wide ? "w-60" : "w-52", "max-h-80 overflow-y-auto")}>
        {({ close }) => <>{children(close)}</>}
      </PopoverPanel>
    </Popover>
  );
}

// Kelių reikšmių filtras (markė, kėbulas, kuras, pavarų dėžė).
function FacetChip({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: { value: string; count: number }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  if (options.length === 0) return null;
  const shown = selected.length === 1 ? selected[0] : selected.length > 1 ? `${label} · ${selected.length}` : label;
  return (
    <ChipPopover label={shown} on={selected.length > 0}>
      {() => (
        <div className="space-y-0.5">
          {options.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-s2">
              <span className="flex items-center gap-2 text-fg-soft">
                <input
                  type="checkbox"
                  checked={selected.includes(o.value)}
                  onChange={() => onToggle(o.value)}
                  className="h-4 w-4 rounded border-line bg-s2 accent-petrol"
                />
                {o.value}
              </span>
              <span className="text-[12px] text-dim">{o.count}</span>
            </label>
          ))}
        </div>
      )}
    </ChipPopover>
  );
}

function priceChipLabel(min: string, max: string) {
  if (min && max) return `Kaina ${min}–${max} €`;
  if (min) return `Kaina nuo ${min} €`;
  if (max) return `Kaina iki ${max} €`;
  return "Kaina";
}

const priceInput =
  "w-full rounded-lg border border-line bg-s2 px-2.5 py-2 text-[13px] text-fg placeholder-dim focus:border-sky focus:outline-none";

// Kompaktiška sąrašo eilutė: visa eilutė – nuoroda; užvedus ar pažymėjus žemėlapyje – paryškinta.
function CarRow({
  car,
  href,
  days,
  isTopPick,
  selected,
  onSelect,
}: {
  car: PublicCar;
  href: string;
  days: number;
  isTopPick: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <Link
      href={href}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      className={clsx(
        "-ml-3 grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-3.5 border-b border-line py-[9px] pl-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky",
        selected && "bg-gradient-to-r from-sky/[0.08] to-transparent shadow-[inset_3px_0_0_var(--color-sky)]",
      )}
    >
      <div className="relative h-[62px] w-24 overflow-hidden rounded-lg bg-s2">
        <Image src={getCarPhoto(car)} alt="" fill sizes="96px" className="object-cover" />
      </div>
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-[15px] font-bold leading-tight text-fg [font-stretch:108%]">
          <span className="truncate">
            {car.marke} {car.modelis}
          </span>
          {isTopPick && (
            <span className="hidden shrink-0 rounded border border-accent/50 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wide text-accent [font-stretch:100%] sm:inline lg:hidden xl:inline">
              Puikus pasiūlymas
            </span>
          )}
        </h3>
        <p className="mt-1 truncate text-[12px] text-muted">
          {capitalize(car.kuro_tipas)} · {capitalize(car.pavaru_deze)} · {car.sedimos_vietos} vietos
        </p>
      </div>
      <div className="text-right">
        <span className="font-num block text-[22px] leading-none text-fg">{car.kaina_parai * Math.max(days, 1)} €</span>
        <span className="font-num mt-1 block text-[11.5px] font-normal text-muted [font-stretch:100%]">{car.kaina_parai} € / parai</span>
      </div>
    </Link>
  );
}

export default function AutomobiliaiClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState<SearchValue>({ location: "", ...defaultDateRange() });
  const { cars, isLoading, error } = usePublicCars({ dateFrom: search.dateFrom, dateTo: search.dateTo });
  const [sort, setSort] = useState<SortKey>("recommended");
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  // Sąraše užvestas ar fokusuotas automobilis – rodomas kortelėje žemėlapyje.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Siaurame ekrane žemėlapis atidaromas per visą langą.
  const [mapOpen, setMapOpen] = useState(false);

  const [marke, setMarke] = useState<string[]>([]);
  const [kebuloTipas, setKebuloTipas] = useState<string[]>([]);
  const [kuroTipas, setKuroTipas] = useState<string[]>([]);
  const [pavaruDeze, setPavaruDeze] = useState<string[]>([]);
  const [minKaina, setMinKaina] = useState<string>("");
  const [maxKaina, setMaxKaina] = useState<string>("");
  const [sedimosVietos, setSedimosVietos] = useState<number | null>(null);
  const [vietosId, setVietosId] = useState<number | null>(null);

  // Iš URL parametrų (ateinant iš pradinio puslapio paieškos) paimame pradinę vietą ir datas.
  useEffect(() => {
    const loc = searchParams.get("location");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    setSearch({ location: loc ?? "", dateFrom: dateFrom ?? defaultDateRange().dateFrom, dateTo: dateTo ?? defaultDateRange().dateTo });
    setMarke([]); setPavaruDeze([]); setMinKaina(""); setMaxKaina(""); setSedimosVietos(null);
  }, [searchParams]);

  // Iš pradinio puslapio "Automobilių tipai" kortelių (ateina su ?kebulas= arba ?kuras=).
  useEffect(() => {
    const kebulas = searchParams.get("kebulas");
    const kuras = searchParams.get("kuras");
    setKebuloTipas(kebulas ? [kebulas] : []);
    setKuroTipas(kuras ? [kuras] : []);
  }, [searchParams]);

  // search.location visada tiksliai atitinka vieno padalinio miestą (LocationSearch
  // renkasi tik iš tikrų vietų, ne laisvo teksto), tad filtro vietos_id tiesiog
  // sinchronizuojame su juo - taip pasikeitus antraštės vietos laukui rezultatai
  // realiai atsinaujina, o ne tik iš pradinio URL.
  useEffect(() => {
    if (!search.location) { setVietosId(null); return; }
    const match = LOCATIONS.find((l) => l.city === search.location);
    setVietosId(match?.vietos_id ?? null);
  }, [search.location]);

  // Per visą langą atidarytas žemėlapis – modalinis langas: fokusas perkeliamas į jį, likęs puslapis
  // neaktyvus (inert) ir neslenka, Escape uždaro, o uždarius fokusas grįžta į „Žemėlapis“ mygtuką.
  // Praplatinus langą iki 1024 px žemėlapis vėl tampa įprasta puslapio dalimi.
  const mapButton = useRef<HTMLButtonElement>(null);
  const listButton = useRef<HTMLButtonElement>(null);
  const mapWasOpen = useRef(false);
  useEffect(() => {
    if (!mapOpen) {
      if (mapWasOpen.current) mapButton.current?.focus();
      mapWasOpen.current = false;
      return;
    }
    mapWasOpen.current = true;
    listButton.current?.focus();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMapOpen(false);
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => {
      if (wide.matches) setMapOpen(false);
    };
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [mapOpen]);

  const toggle = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const facets = useMemo(() => {
    const count = (key: keyof PublicCar) => {
      const map = new Map<string, number>();
      cars.forEach((c) => {
        const v = String(c[key]);
        map.set(v, (map.get(v) ?? 0) + 1);
      });
      return Array.from(map.entries())
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count);
    };
    return {
      marke: count("marke"),
      kebuloTipas: count("kebulo_tipas"),
      kuroTipas: count("kuro_tipas"),
      pavaruDeze: count("pavaru_deze"),
    };
  }, [cars]);

  // Filtrai BE vietos - kad visi padaliniai liktų matomi/spaudžiami žemėlapyje net kai vienas pasirinktas.
  const filteredExceptLocation = useMemo(() => {
    return cars.filter((c) => {
      if (marke.length && !marke.includes(c.marke)) return false;
      if (kebuloTipas.length && !kebuloTipas.includes(c.kebulo_tipas)) return false;
      if (kuroTipas.length && !kuroTipas.includes(c.kuro_tipas)) return false;
      if (pavaruDeze.length && !pavaruDeze.includes(c["pavaru_deze"])) return false;
      if (minKaina && c.kaina_parai < Number(minKaina)) return false;
      if (maxKaina && c.kaina_parai > Number(maxKaina)) return false;
      if (sedimosVietos && c.sedimos_vietos < sedimosVietos) return false;
      return true;
    });
  }, [cars, marke, kebuloTipas, kuroTipas, pavaruDeze, minKaina, maxKaina, sedimosVietos]);

  const filtered = useMemo(() => {
    if (!vietosId) return filteredExceptLocation;
    return filteredExceptLocation.filter((c) => c.lokacija?.vietos_id === vietosId);
  }, [filteredExceptLocation, vietosId]);

  // "Rekomenduojama" balas - derina kainą (žemesnė geriau, svoris 0.6) ir metus (naujesni
  // geriau, svoris 0.4), normalizuota pagal šiuo metu matomus rezultatus. Naudojama ir
  // numatytajam rūšiavimui, ir TOP 3 "Puikus pasiūlymas" ženkleliui (žr. CarRow).
  const scoreById = useMemo(() => {
    const map = new Map<number, number>();
    if (filtered.length === 0) return map;
    const prices = filtered.map((c) => c.kaina_parai);
    const years = filtered.map((c) => c.metai);
    const minP = Math.min(...prices), maxP = Math.max(...prices);
    const minY = Math.min(...years), maxY = Math.max(...years);
    filtered.forEach((c) => {
      const priceScore = maxP > minP ? 1 - (c.kaina_parai - minP) / (maxP - minP) : 1;
      const yearScore = maxY > minY ? (c.metai - minY) / (maxY - minY) : 1;
      map.set(c.automobilio_id, priceScore * 0.6 + yearScore * 0.4);
    });
    return map;
  }, [filtered]);

  const topPickIds = useMemo(() => {
    if (filtered.length < 4) return new Set<number>();
    return new Set(
      [...scoreById.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id)
    );
  }, [scoreById, filtered.length]);

  function carDistanceKm(car: PublicCar): number {
    const loc = car.lokacija ? LOCATIONS.find((l) => l.vietos_id === car.lokacija!.vietos_id) : null;
    if (!loc) return Infinity;
    return distanceKm(mapCenter.lat, mapCenter.lng, loc.lat, loc.lng);
  }

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sort === "kaina_asc") copy.sort((a, b) => a.kaina_parai - b.kaina_parai);
    else if (sort === "quality") copy.sort((a, b) => b.metai - a.metai);
    // Tos pačios vietos automobiliai lieka kartu (miesto antraštės), viduje – pigiausi pirma.
    else if (sort === "closest") copy.sort((a, b) => carDistanceKm(a) - carDistanceKm(b) || (a.lokacija?.vietos_id ?? 0) - (b.lokacija?.vietos_id ?? 0) || a.kaina_parai - b.kaina_parai);
    else copy.sort((a, b) => (scoreById.get(b.automobilio_id) ?? 0) - (scoreById.get(a.automobilio_id) ?? 0));
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, sort, mapCenter, scoreById]);

  // Žemėlapio taškai skaičiuojami BE vietos filtro (žr. filteredExceptLocation aukščiau),
  // kad visi padaliniai liktų matomi nepriklausomai nuo to, kuris šiuo metu pasirinktas.
  const mapStats = useMemo(() => {
    const map: Record<number, { count: number; minPrice: number }> = {};
    filteredExceptLocation.forEach((c) => {
      const id = c.lokacija?.vietos_id;
      if (!id) return;
      const existing = map[id];
      if (!existing) {
        map[id] = { count: 1, minPrice: c.kaina_parai };
      } else {
        existing.count += 1;
        existing.minPrice = Math.min(existing.minPrice, c.kaina_parai);
      }
    });
    return map;
  }, [filteredExceptLocation]);

  const days = rentalDays(search.dateFrom, search.dateTo);
  const selectedCar = sorted.find((c) => c.automobilio_id === selectedId) ?? null;
  // Iškritęs iš rezultatų automobilis pamirštamas, kad nuėmus filtrą jo kortelė negrįžtų savaime.
  useEffect(() => {
    if (selectedId !== null && !sorted.some((c) => c.automobilio_id === selectedId)) setSelectedId(null);
  }, [sorted, selectedId]);
  const carHref = (car: PublicCar) => {
    const params = new URLSearchParams({ dateFrom: search.dateFrom, dateTo: search.dateTo });
    if (search.location) params.set("location", search.location);
    return `/automobiliai/${car.automobilio_id}?${params}`;
  };

  // Datų laukai NIEKADA neturi likti tušti - "Išvalyti" grąžina juos į numatytąjį
  // (šiandien -> rytoj) intervalą, ne į "", lygiai kaip pradinė šio komponento būsena.
  const clearFilters = () => {
    setMarke([]);
    setKebuloTipas([]);
    setKuroTipas([]);
    setPavaruDeze([]);
    setMinKaina("");
    setMaxKaina("");
    setSedimosVietos(null);
    setVietosId(null);
    setSearch({ location: "", ...defaultDateRange() });
    // BŪTINA - be šito URL (?kebulas=/?kuras=/?location=/...) liktų SENAS, ir perkrovus puslapį efektai aukščiau (searchParams -> search/kebuloTipas/kuroTipas) VĖL pritaikytų TUOS PAČIUS filtrus, kuriuos vartotojas ką tik "išvalė".
    router.replace("/automobiliai");
  };

  // „Visi“ nuima automobilio savybių filtrus, bet palieka paiešką (vietą ir datas).
  const attributeFilterCount =
    marke.length + kebuloTipas.length + kuroTipas.length + pavaruDeze.length +
    (minKaina ? 1 : 0) + (maxKaina ? 1 : 0) + (sedimosVietos ? 1 : 0);
  const clearAttributeFilters = () => {
    setMarke([]);
    setKebuloTipas([]);
    setKuroTipas([]);
    setPavaruDeze([]);
    setMinKaina("");
    setMaxKaina("");
    setSedimosVietos(null);
    // ?kebulas= / ?kuras= iš URL, kitaip perkrovus puslapį jie vėl būtų pritaikyti.
    if (searchParams.get("kebulas") || searchParams.get("kuras")) router.replace(buildAutomobiliaiHref(search));
  };
  const searchCount = vietosId ? cars.filter((c) => c.lokacija?.vietos_id === vietosId).length : cars.length;

  // Datos skaičiuojamos kaip "aktyvus filtras" tik kai jos SKIRIASI nuo numatytojo
  // intervalo - priešingu atveju jos būtų amžinai įskaičiuotos (nes dabar niekada
  // nėra tuščios), ir "Išvalyti" mygtukas niekada neišnyktų net nieko nepasirinkus.
  const defaultRange = defaultDateRange();
  const activeFilterCount =
    attributeFilterCount + (vietosId ? 1 : 0) +
    (search.dateFrom !== defaultRange.dateFrom ? 1 : 0) +
    (search.dateTo !== defaultRange.dateTo ? 1 : 0);

  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "";
  const groups = sort === "closest" ? groupByLocation(sorted) : [{ vietosId: null, cars: sorted }];

  return (
    <div className="relative flex min-h-screen flex-col bg-page lg:h-screen lg:overflow-hidden">
      {/* „contents“ – apvalkalas neturi savo dėžutės, tad antraštės sticky elgsena nesikeičia. */}
      <div className="contents" inert={mapOpen}>
      <PublicHeader
        searchValue={search}
        onSearchChange={setSearch}
        onSearchSubmit={() => router.push(buildAutomobiliaiHref(search))}
      />

      {/* Lokacija ir datos valdomos PublicHeader paieškoje; ši juosta – automobilio savybių filtrai ir rikiavimas. */}
      <div className="flex h-[58px] shrink-0 items-center gap-2 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:px-6 xl:px-10">
        <button type="button" className={chipClass(attributeFilterCount === 0)} onClick={clearAttributeFilters} aria-pressed={attributeFilterCount === 0}>
          Visi <span className="font-num text-[13px] [font-stretch:100%]">{isLoading ? "" : searchCount}</span>
        </button>
        <ChipPopover label={priceChipLabel(minKaina, maxKaina)} on={Boolean(minKaina || maxKaina)}>
          {() => (
            <div className="p-1">
              <p className="mb-2 text-[12px] text-muted">Kaina parai, €</p>
              <div className="flex items-center gap-1.5">
                <input type="number" min={0} placeholder="nuo" aria-label="Kaina nuo" value={minKaina} onChange={(e) => setMinKaina(e.target.value)} className={priceInput} />
                <span className="text-dim">–</span>
                <input type="number" min={0} placeholder="iki" aria-label="Kaina iki" value={maxKaina} onChange={(e) => setMaxKaina(e.target.value)} className={priceInput} />
              </div>
            </div>
          )}
        </ChipPopover>

        <span className="mx-1 h-[22px] w-px shrink-0 bg-line" aria-hidden />

        <FacetChip label="Markė" options={facets.marke} selected={marke} onToggle={(v) => toggle(marke, setMarke, v)} />
        <FacetChip label="Kėbulas" options={facets.kebuloTipas} selected={kebuloTipas} onToggle={(v) => toggle(kebuloTipas, setKebuloTipas, v)} />
        <FacetChip label="Kuras" options={facets.kuroTipas} selected={kuroTipas} onToggle={(v) => toggle(kuroTipas, setKuroTipas, v)} />
        <FacetChip label="Pavarų dėžė" options={facets.pavaruDeze} selected={pavaruDeze} onToggle={(v) => toggle(pavaruDeze, setPavaruDeze, v)} />
        <ChipPopover label={sedimosVietos ? `${sedimosVietos}+ vietos` : "Vietų sk."} on={Boolean(sedimosVietos)}>
          {(close) => (
            <div className="space-y-0.5">
              <button type="button" onClick={() => { setSedimosVietos(null); close(); }} className={optionClass(!sedimosVietos)}>
                Visos
              </button>
              {[2, 4, 5, 7].map((n) => (
                <button key={n} type="button" onClick={() => { setSedimosVietos(n); close(); }} className={optionClass(sedimosVietos === n)}>
                  {n}+ vietos
                </button>
              ))}
            </div>
          )}
        </ChipPopover>

        {activeFilterCount > 0 && (
          <button type="button" onClick={clearFilters} className={clsx(chipBase, "border-transparent text-muted hover:text-fg")}>
            <FiX aria-hidden /> Išvalyti ({activeFilterCount})
          </button>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2 pl-2">
          <span className="hidden text-[13px] text-muted xl:inline">Rikiuoti:</span>
          <Popover className="shrink-0">
            <PopoverButton className={chipClass(false)} aria-label={`Rikiuoti: ${sortLabel}`}>
              {sortLabel}
              <FiChevronDown className="text-[12px]" aria-hidden />
            </PopoverButton>
            <PopoverPanel transition anchor="bottom end" className={clsx(panelClass, "w-56")}>
              {({ close }) => (
                <div className="space-y-0.5">
                  {SORT_OPTIONS.map((o) => (
                    <button key={o.value} type="button" onClick={() => { setSort(o.value); close(); }} className={optionClass(sort === o.value)}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </PopoverPanel>
          </Popover>
        </div>
      </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[420px_minmax(0,1fr)] xl:grid-cols-[500px_minmax(0,1fr)]">
        <div inert={mapOpen} className="min-h-0 overflow-y-auto border-line px-4 pb-24 pt-4 sm:px-6 lg:border-r lg:pb-6 lg:pl-7 lg:pr-5">
          <h1 className="text-[19px] font-bold text-fg [font-stretch:112%]">
            {isLoading ? "Kraunama..." : error ? "Automobiliai" : freeCarsLabel(sorted.length)}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-muted">{searchDatesLabel(search.dateFrom, search.dateTo)}</p>

          {error && <p className="mt-6 text-[13px] text-muted">{error}</p>}

          {!error && !isLoading && sorted.length === 0 && (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <FiSlash className="text-3xl text-dim" aria-hidden />
              <p className="text-[13px] text-muted">Pagal pasirinktus filtrus automobilių nerasta.</p>
              <button type="button" onClick={clearFilters} className="text-[13px] text-sky hover:underline">
                Išvalyti filtrus
              </button>
            </div>
          )}

          {!error && (
            <div className="mt-2">
              {groups.map((group, index) => (
                <section key={`${group.vietosId}-${index}`} aria-label={sort === "closest" ? LOCATIONS.find((l) => l.vietos_id === group.vietosId)?.city : undefined}>
                  {sort === "closest" && (
                    <div className="mt-3.5 flex items-baseline justify-between gap-3 border-b border-line pb-1.5 text-[12px]">
                      <b className="text-[13.5px] text-fg">
                        {LOCATIONS.find((l) => l.vietos_id === group.vietosId)?.city ?? "Kita vieta"} · {group.cars.length}
                      </b>
                      <span className="truncate text-muted">{pickupAddress(group.vietosId)}</span>
                    </div>
                  )}
                  {group.cars.map((car) => (
                    <CarRow
                      key={car.automobilio_id}
                      car={car}
                      href={carHref(car)}
                      days={days}
                      isTopPick={topPickIds.has(car.automobilio_id)}
                      selected={car.automobilio_id === selectedId}
                      onSelect={() => setSelectedId(car.automobilio_id)}
                    />
                  ))}
                </section>
              ))}
            </div>
          )}
        </div>

        <div
          className={clsx(
            "min-h-0",
            mapOpen ? "fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-auto" : "relative hidden lg:block",
          )}
          role={mapOpen ? "dialog" : undefined}
          aria-modal={mapOpen || undefined}
          aria-label={mapOpen ? "Žemėlapis" : undefined}
        >
          <CarResultsMap
            stats={mapStats}
            activeVietosId={vietosId}
            highlightVietosId={selectedCar?.lokacija?.vietos_id ?? null}
            // Funkcinė setState forma - visada mato NAUJAUSIĄ vietosId, net jei
            // Leaflet event handler closure (CarResultsMap.tsx) būtų pasenusi.
            onSelectLocation={(id) => {
              const next = vietosId === id ? null : id;
              setVietosId(next);
              setSearch((current) => ({ ...current, location: LOCATIONS.find((place) => place.vietos_id === next)?.city ?? "" }));
            }}
            onCenterChange={(lat, lng) => setMapCenter({ lat, lng })}
          />

          {mapOpen && (
            <button
              ref={listButton}
              type="button"
              onClick={() => setMapOpen(false)}
              className="absolute left-1/2 top-4 z-[600] flex -translate-x-1/2 items-center gap-2 rounded-full border border-line-strong bg-s1 px-4 py-2 text-[13px] font-semibold text-fg shadow-lg shadow-black/40 lg:hidden"
            >
              <FiList aria-hidden /> Sąrašas
            </button>
          )}

          {selectedCar && (
            <div className="absolute bottom-6 left-4 right-20 z-[600] overflow-hidden rounded-[14px] border border-line bg-s1/95 shadow-2xl shadow-black/50 backdrop-blur sm:left-6 sm:right-auto sm:w-[300px]">
              <div className="relative h-[150px] bg-s2">
                <Image src={getCarPhoto(selectedCar)} alt={`${selectedCar.marke} ${selectedCar.modelis}`} fill sizes="300px" className="object-cover" />
                <button
                  type="button"
                  aria-label="Uždaryti kortelę"
                  onClick={() => setSelectedId(null)}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-page/75 text-fg-soft transition hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
                >
                  <FiX aria-hidden />
                </button>
              </div>
              <div className="px-4 pb-4 pt-3">
                <h2 className="text-[17px] font-bold text-fg">
                  {selectedCar.marke} {selectedCar.modelis}
                </h2>
                <p className="mt-0.5 text-[12px] text-muted">
                  {selectedCar.lokacija?.miestas ?? "Vieta nenurodyta"}
                  {pickupAddress(selectedCar.lokacija?.vietos_id) && ` · ${pickupAddress(selectedCar.lokacija?.vietos_id)}`} · paėmimas nuo {DEFAULT_PICKUP_HOUR}:00
                </p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p>
                    <b className="font-num text-[26px] leading-none text-fg">{selectedCar.kaina_parai * Math.max(days, 1)} €</b>{" "}
                    <span className="text-[12px] text-muted">{days > 0 ? forDaysLabel(days) : "parai"}</span>
                  </p>
                  <Link
                    href={carHref(selectedCar)}
                    className="rounded-lg bg-accent px-3.5 py-2 text-[13px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
                  >
                    Pasirinkti
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lieka DOM'e ir atidarius žemėlapį, kad uždarius į jį būtų galima grąžinti fokusą. */}
      <button
        ref={mapButton}
        type="button"
        onClick={() => setMapOpen(true)}
        className={clsx(
          "fixed bottom-5 left-1/2 z-40 -translate-x-1/2 items-center gap-2 rounded-full border border-sky/40 bg-petrol px-5 py-2.5 text-[14px] font-semibold text-fg shadow-xl shadow-black/50 transition hover:border-sky focus:outline-none focus-visible:ring-2 focus-visible:ring-sky lg:hidden",
          mapOpen ? "hidden" : "flex",
        )}
      >
        <FiMap aria-hidden /> Žemėlapis
      </button>
    </div>
  );
}
