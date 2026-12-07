"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { clsx } from "clsx";
import PublicHeader from "./PublicHeader";
import PublicFooter from "./PublicFooter";
import BookingCalendar from "./BookingCalendar";
import SignInModal from "./SignInModal";
import { SearchValue } from "./SearchForm";
import { usePublicCar, usePublicCars } from "@/hooks/usePublicCars";
import { getCarPhoto } from "@/utils/carPhoto";
import { buildAutomobiliaiHref } from "@/utils/publicSearch";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { createCustomerReservation, CustomerReservation } from "@/hooks/useCustomerReservations";
import { RETURN_BY_HOUR, shortDateLabel } from "@/features/dashboard/today";
import { capitalize, carsLabel, cityLocative, pluralLt } from "@/features/catalog/catalog";

import { earliestPickupHour, MAX_DRAFT_EXTRAS, pickupHours, toggleExtra } from "@/features/booking/bookingDraft";
import { bookingSearchParams, type BookingSearch } from "@/features/booking/bookingSearch";
import { useBookingOptions } from "@/features/booking/useBookingOptions";
import { priceDifference } from "@/features/booking/priceRequest";
import { usePriceQuote } from "@/features/booking/usePriceQuote";
import { isValidIsoDate } from "@/utils/isoDate";

const STATUS_NOTE: Record<string, string> = {
  laisvas: "Šiuo metu laisvas",
  isnuomotas: "Šiuo metu išnuomotas",
  servise: "Šiuo metu techninėje priežiūroje",
  remonte: "Šiuo metu remontuojamas",
};

const euro = (amount: number) => `${amount.toLocaleString("lt-LT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export default function CarDetailClient({
  id,
  initialBookingSearch,
  initialLocation,
}: {
  id: number;
  initialBookingSearch: BookingSearch;
  initialLocation?: string;
}) {
  const router = useRouter();
  const [headerSearch, setHeaderSearch] = useState<SearchValue>(() => {
    const { dateFrom, dateTo } = initialBookingSearch;
    const valid = typeof dateFrom === "string" && typeof dateTo === "string" &&
      isValidIsoDate(dateFrom) && isValidIsoDate(dateTo) && dateFrom < dateTo;
    return { location: initialLocation ?? "", ...(valid ? { dateFrom, dateTo } : { dateFrom: "", dateTo: "" }) };
  });
  const preferences = useBookingOptions(id, initialBookingSearch);
  const { rules, selection, pickupHour, draft } = preferences;

  const { car, isLoading, notFound, error: carError } = usePublicCar(id);
  const [quoteRetry, setQuoteRetry] = useState(0);
  const price = usePriceQuote(draft ? { carId: id, from: draft.from, to: draft.to, extras: draft.extras } : null, quoteRetry);
  const quote = price.status === "ready" ? price.quote : null;
  const difference = priceDifference(price);
  const daysLabel = quote ? `${quote.paru_skaicius} ${pluralLt(quote.paru_skaicius, "para", "paros", "parų")}` : "";
  const free = quote?.laisvas === true;
  const optionsReady = rules !== undefined;
  const dateFrom = draft?.from ?? "";
  const dateTo = draft?.to ?? "";
  useEffect(() => {
    if (optionsReady && (!selection.from || dateTo)) setHeaderSearch((current) => ({ ...current, dateFrom, dateTo }));
  }, [optionsReady, selection.from, dateFrom, dateTo]);
  const { location } = headerSearch;
  const search = headerSearch.dateFrom && headerSearch.dateTo ? headerSearch : { location, dateFrom: "", dateTo: "" };
  const bookingQuery = bookingSearchParams(draft, initialLocation).toString();

  useEffect(() => {
    if (!optionsReady) return;
    const url = new URL(window.location.href);
    const saved = new URLSearchParams(bookingQuery);
    for (const key of ["dateFrom", "dateTo", "valanda", "paslaugos", "location"]) {
      const value = saved.get(key);
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [optionsReady, bookingQuery]);

  // Nuorodai atgal: kiek laisvų automobilių rodo ta pati katalogo paieška.
  const { cars: searchCars, isLoading: searchLoading, error: searchError } = usePublicCars({ dateFrom: search.dateFrom, dateTo: search.dateTo });
  const backCount = search.location ? searchCars.filter((c) => c.lokacija?.miestas === search.location).length : searchCars.length;
  // Skaičius – tik gavus šio intervalo sąrašą; kraunant ar nepavykus – be skaičiaus.
  const backLabel = searchLoading || searchError
    ? "Atgal į katalogą"
    : `${carsLabel(backCount)} ${search.location ? cityLocative(search.location) : "visoje Lietuvoje"}`;

  const { customer, token } = useCustomerAuth();
  const [signInOpen, setSignInOpen] = useState(false);
  const [booking, setBooking] = useState<"idle" | "submitting" | "error">("idle");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookedReservation, setBookedReservation] = useState<CustomerReservation | null>(null);
  // Jei "Rezervuoti" paspausta neprisijungus - šis flag'as leidžia AUTOMATIŠKAI
  // užbaigti rezervaciją iškart po sėkmingo prisijungimo (žr. useEffect žemiau),
  // kad vartotojui nereikėtų antrą kartą spausti to pačio mygtuko.
  const [pendingReservation, setPendingReservation] = useState(false);

  const handleReserve = async () => {
    if (booking === "submitting" || carError || isLoading || !draft || !free) return;
    if (!customer || !token || !car) {
      setPendingReservation(true);
      setSignInOpen(true);
      return;
    }
    setBooking("submitting");
    setBookingError(null);
    try {
      const reservation = await createCustomerReservation(token, car.automobilio_id, draft.from, draft.to);
      setBookedReservation(reservation);
      setBooking("idle");
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Nepavyko sukurti rezervacijos");
      setBooking("error");
    }
  };

  // Užbaigia atidėtą rezervaciją, kai "customer"/"token" atsiranda PO sėkmingo
  // prisijungimo SignInModal'e (žr. "pendingReservation" aukščiau).
  useEffect(() => {
    if (pendingReservation && customer && token) {
      setPendingReservation(false);
      handleReserve();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingReservation, customer, token]);

  const status = quote
    ? { text: free ? "Laisvas jūsų datomis" : "Užimtas jūsų datomis", tone: free ? "text-ok" : "text-bad" }
    : car && !selection.from
      ? { text: STATUS_NOTE[car.automobilio_statusas] ?? "Būsena nenurodyta", tone: car.automobilio_statusas === "laisvas" ? "text-ok" : "text-warn" }
      : null;
  const fuelDetail = car
    ? [car.variklio_turis > 0 ? `${car.variklio_turis} L` : null, `${car.galia_kw} kW`].filter(Boolean).join(" · ")
    : "";
  const returnHour = rules?.grazinimas_iki_val ?? RETURN_BY_HOUR;
  const earliest = rules ? earliestPickupHour(selection.from, rules) : null;

  return (
    // Be overflow-x-hidden ČIA - tai laužia PublicHeader "sticky" pozicionavimą (CSS elgesys: overflow-x nustatymas protėvyje sukuria naują scroll konteinerį, kuriame sticky elementas "prilimpa" tik PRIE JO, o ne prie realaus naršyklės lango).
    <div className="relative min-h-screen bg-page">
      <PublicHeader
        searchValue={headerSearch}
        onSearchChange={setHeaderSearch}
        onSearchSubmit={() => router.push(buildAutomobiliaiHref(search))}
      />

      <main className="mx-auto max-w-[1600px] px-4 pb-16 pt-[22px] sm:px-6 lg:px-10 xl:px-20">
        <Link href={buildAutomobiliaiHref(search)} className="text-[13px] text-muted transition hover:text-fg">
          ← {backLabel}
        </Link>

        {isLoading && (
          <div className="mt-3 rounded-2xl border border-line bg-s1 p-16 text-center text-sm text-muted">Kraunama...</div>
        )}

        {!isLoading && notFound && (
          <div className="mt-3 rounded-2xl border border-line bg-s1 p-16 text-center">
            <p className="mb-3 text-sm text-muted">Tokio automobilio nerasta.</p>
            <Link href="/automobiliai" className="text-sm text-sky hover:underline">
              Grįžti į automobilių sąrašą
            </Link>
          </div>
        )}

        {!isLoading && !notFound && carError && (
          <p role="alert" className="mt-3 rounded-xl border border-bad/40 bg-bad-soft p-4 text-[13px] text-bad">{carError}</p>
        )}

        {!isLoading && !notFound && car && (
          <div className="mt-3 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_440px]">
            <div className="min-w-0">
              <div className="relative h-[240px] overflow-hidden rounded-[14px] bg-s2 sm:h-[340px] lg:h-[420px]">
                <Image
                  src={getCarPhoto(car)}
                  alt={`${car.marke} ${car.modelis}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                  priority
                />
                <span className="absolute bottom-3 left-3 rounded-md bg-page/75 px-2 py-1 text-[11px] text-fg-soft">
                  Iliustracinė nuotrauka
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <h1 className="text-[32px] font-bold leading-none tracking-[-0.035em] text-fg [font-stretch:120%] sm:text-[44px]">
                    {car.marke} {car.modelis}
                  </h1>
                  <p className="mt-2 text-[14px] text-muted">
                    {car.metai} · {car.spalva} · {car.kebulo_tipas}
                  </p>
                </div>
                {status && (
                  <p className={clsx("flex items-center gap-2 text-[14px] font-semibold", status.tone)}>
                    <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
                    {status.text}
                  </p>
                )}
              </div>

              <dl className="mt-6 grid grid-cols-2 border-y border-line sm:grid-cols-4">
                <KeySpec value={String(car.sedimos_vietos)} label="vietos" />
                <KeySpec value={capitalize(car.pavaru_deze)} label="pavarų dėžė" />
                <KeySpec value={capitalize(car.kuro_tipas)} label={fuelDetail} />
                <KeySpec value={car.rida.toLocaleString("lt-LT")} label="km rida" />
              </dl>

              <dl className="mt-5 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                <MoreSpec label="Kėbulo tipas" value={capitalize(car.kebulo_tipas)} />
                <MoreSpec label="Spalva" value={capitalize(car.spalva)} />
                <MoreSpec label="Variklio tūris" value={car.variklio_turis > 0 ? `${car.variklio_turis} L` : "—"} />
                <MoreSpec label="Galia" value={`${car.galia_kw} kW`} />
                <MoreSpec label="Klimato kontrolė" value={car.klimato_kontrole ? "Yra" : "Nėra"} />
                <MoreSpec label="Navigacija" value={car.navigacija ? "Yra" : "Nėra"} />
              </dl>

              {car.lokacija && (
                <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <PlaceCard
                    title="Paėmimas"
                    place={car.lokacija.pavadinimas}
                    address={car.lokacija.adresas}
                    when={selection.from && pickupHour !== null ? `${shortDateLabel(selection.from)}, ${pickupHour}:00` : "Pasirinkite paėmimo datą"}
                  />
                  <PlaceCard
                    title="Grąžinimas"
                    place={car.lokacija.pavadinimas}
                    address={car.lokacija.adresas}
                    when={selection.to ? `${shortDateLabel(selection.to)}, iki ${returnHour}:00` : `iki ${returnHour}:00`}
                  />
                </div>
              )}
            </div>

            <aside className="h-fit overflow-hidden rounded-2xl border border-line bg-s1 lg:sticky lg:top-[88px] lg:self-start">
              <div className="flex items-baseline justify-between border-b border-line bg-gradient-to-b from-petrol/30 to-transparent px-5 py-4">
                <span className="text-[13px] text-muted">Kaina</span>
                <span>
                  <span className="font-num text-[32px] leading-none text-fg">{euro(car.kaina_parai)}</span>{" "}
                  <span className="text-[12px] text-muted">/ parai</span>
                </span>
              </div>

              <div>
                {bookedReservation ? (
                  <div className="p-5">
                    <div className="mb-4 rounded-lg border border-ok/30 bg-ok-soft px-3 py-2 text-[13px] font-medium text-ok">
                      Rezervacija pateikta - laukiama darbuotojo patvirtinimo
                    </div>
                    <div className="mb-4 space-y-2 text-[13px] text-fg-soft">
                      <div className="flex justify-between">
                        <span className="text-muted">Laikotarpis</span>
                        <span>
                          {bookedReservation.rezervacijos_pradzia} - {bookedReservation.rezervacijos_pabaiga}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Dienos</span>
                        <span>{bookedReservation.dienu_skaicius}</span>
                      </div>
                      <div className="flex items-baseline justify-between border-t border-line pt-3">
                        <span className="text-[16px] font-bold text-fg">Iš viso</span>
                        <span className="font-num text-[24px] text-fg">{euro(bookedReservation.viso_kaina)}</span>
                      </div>
                    </div>
                    <Link
                      href="/paskyra"
                      className="flex h-12 w-full items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
                    >
                      Peržiūrėti Mano paskyroje
                    </Link>
                  </div>
                ) : (
                  <>
                    {preferences.notice && <p role="alert" className="px-5 pt-4 text-sm text-warn">{preferences.notice}</p>}
                    {preferences.error && <p role="alert" className="px-5 pt-4 text-sm text-bad">
                      Nepavyko įkelti nuomos taisyklių arba paslaugų.{" "}
                      <button type="button" className="underline" onClick={preferences.retry}>Bandyti dar kartą</button>
                    </p>}
                    {!rules && !preferences.error && <p role="status" className="px-5 pt-4 text-sm text-muted">Įkeliami rezervavimo pasirinkimai…</p>}
                    {rules && (
                      <>
                        <BookingCalendar carId={id} rules={rules} selection={selection} onChange={preferences.changeSelection}
                          todayClosed={earliestPickupHour(rules.siandien, rules) === null} />
                        <section aria-labelledby="pickup-heading" className="border-b border-line px-5 py-4">
                          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted" id="pickup-heading">
                            Paėmimo valanda{selection.from ? ` · ${shortDateLabel(selection.from)}` : ""}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {pickupHours(rules.paemimas_nuo_val, rules.paemimas_iki_val).map((hour) => {
                              const passed = earliest === null || hour < earliest;
                              return (
                                <button type="button" key={hour} disabled={!selection.from || passed}
                                  aria-pressed={Boolean(selection.from && hour === pickupHour)}
                                  onClick={() => preferences.changeHour(hour)}
                                  className={clsx("min-w-10 flex-1 rounded-lg border px-1 py-1.5 text-xs font-semibold disabled:text-dim",
                                    selection.from && hour === pickupHour ? "border-sky bg-sky/10 text-sky" : "border-line",
                                    passed && "line-through")}>{hour}:00</button>
                              );
                            })}
                          </div>
                        </section>
                        {preferences.availableExtras.length > 0 && (
                          <div role="group" aria-label="Papildomos paslaugos" className="space-y-2 border-b border-line px-5 py-4">
                            {preferences.availableExtras.map((extra) => {
                              const selected = preferences.extras.includes(extra.kodas);
                              return (
                                <label key={extra.kodas} className="flex items-center gap-2 text-[13px] text-fg">
                                  <input type="checkbox" checked={selected} className="size-4 accent-sky"
                                    disabled={!selected && preferences.extras.length >= MAX_DRAFT_EXTRAS}
                                    onChange={() => preferences.changeExtras(toggleExtra(preferences.extras, extra.kodas))} />
                                  <span>{extra.pavadinimas}</span>
                                  <span className="ml-auto shrink-0 text-muted">+{euro(extra.kaina_parai)} / parai</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                    <div className="p-5">
                      {price.status === "loading" && <p role="status" className="mb-3 text-sm text-muted">Įkeliamas kainos pasiūlymas…</p>}
                      {price.status === "error" && <p role="alert" className="mb-3 text-sm text-bad">
                        {price.error instanceof Error ? price.error.message : "Nepavyko gauti kainos pasiūlymo."}{" "}
                        <button type="button" className="underline" onClick={() => setQuoteRetry(quoteRetry + 1)}>Bandyti dar kartą</button>
                      </p>}
                      {quote && !free && <p role="alert" className="mb-3 text-sm text-bad">Užimtas pasirinktu laikotarpiu</p>}
                      {difference !== null && difference !== 0 && (
                        <p role="status" className="mb-3 text-sm text-muted">
                          Kaina {difference > 0 ? "padidėjo" : "sumažėjo"} {euro(Math.abs(difference))}.
                        </p>
                      )}
                      {quote && (
                        <dl className="mb-4 space-y-2 text-[13px] text-fg-soft">
                          <div className="flex justify-between gap-2">
                            <dt className="text-muted">Nuoma · {daysLabel} × {euro(quote.kaina_parai)}</dt>
                            <dd>{euro(quote.nuomos_suma)}</dd>
                          </div>
                          {quote.paslaugos.map((extra) => (
                            <div key={extra.kodas} className="flex justify-between gap-2">
                              <dt className="text-muted">{extra.pavadinimas} · {daysLabel} × {euro(extra.kaina_parai)}</dt>
                              <dd>{euro(extra.suma)}</dd>
                            </div>
                          ))}
                          <div className="flex items-baseline justify-between pt-2">
                            <dt className="text-[16px] font-bold text-fg">Iš viso</dt>
                            <dd className="font-num text-[24px] text-fg">{euro(quote.viso)}</dd>
                          </div>
                        </dl>
                      )}

                      <button
                        onClick={handleReserve}
                        disabled={!draft || !free || booking === "submitting"}
                        title={
                          !draft
                            ? "Pasirink nuomos laikotarpį"
                            : quote && !free
                              ? "Automobilis užimtas pasirinktu laikotarpiu"
                              : undefined
                        }
                        className="h-12 w-full rounded-xl bg-accent text-[15px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky disabled:cursor-not-allowed disabled:bg-s3 disabled:text-muted"
                      >
                        {booking === "submitting"
                          ? "Rezervuojama..."
                          : !customer && draft && free
                            ? "Prisijungti ir rezervuoti"
                            : "Rezervuoti"}
                      </button>
                      {bookingError && <p className="mt-2 text-center text-[12px] text-bad">{bookingError}</p>}
                      <p className="mt-3 text-center text-[12px] text-muted">
                        Rezervaciją peržiūrės ir patvirtins AutoRent darbuotojas.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <PublicFooter />

      <SignInModal returnTo={`/automobiliai/${id}${bookingQuery ? `?${bookingQuery}` : ""}`} isOpen={signInOpen} onSuccess={() => setSignInOpen(false)} onClose={() => { setSignInOpen(false); setPendingReservation(false); }} />
    </div>
  );
}

// Pagrindinė savybė juostoje: didelė reikšmė ir paaiškinimas po ja.
function KeySpec({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse border-line py-3.5 pl-4 [&:nth-child(odd)]:border-r [&:nth-child(n+3)]:border-t sm:border-r sm:last:border-r-0 sm:[&:nth-child(n+3)]:border-t-0">
      <dt className="mt-1 text-[12px] text-muted">{label}</dt>
      <dd className="font-num truncate text-[26px] leading-none text-fg">{value}</dd>
    </div>
  );
}

function MoreSpec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-line py-2 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-fg">{value}</dd>
    </div>
  );
}

function PlaceCard({ title, place, address, when }: { title: string; place: string; address: string; when: string }) {
  return (
    <div className="rounded-xl border border-line bg-s1 px-4 py-3.5">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted [font-stretch:100%]">{title}</p>
      <p className="mt-1.5 text-[15px] font-bold text-fg">{place}</p>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-0.5 block text-[12.5px] text-muted transition hover:text-sky"
      >
        {address}
      </a>
      <p className="mt-0.5 text-[12.5px] text-fg-soft">{when}</p>
    </div>
  );
}
