"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { clsx } from "clsx";
import PublicHeader from "./PublicHeader";
import PublicFooter from "./PublicFooter";
import DatePicker from "./DatePicker";
import SignInModal from "./SignInModal";
import { SearchValue } from "./SearchForm";
import { usePublicCar, usePublicCars, useCarBusyDates } from "@/hooks/usePublicCars";
import { getCarPhoto } from "@/utils/carPhoto";
import { buildAutomobiliaiHref } from "@/utils/publicSearch";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { createCustomerReservation, CustomerReservation } from "@/hooks/useCustomerReservations";
import { defaultDateRange, nextDay } from "@/utils/formatLt";
import { DEFAULT_PICKUP_HOUR, RETURN_BY_HOUR, shortDateLabel } from "@/features/dashboard/today";
import { capitalize, carsLabel, cityLocative, pluralLt } from "@/features/catalog/catalog";

const STATUS_NOTE: Record<string, string> = {
  laisvas: "Šiuo metu laisvas",
  isnuomotas: "Šiuo metu išnuomotas",
  servise: "Šiuo metu techninėje priežiūroje",
  remonte: "Šiuo metu remontuojamas",
};

const euro = (amount: number) => `${Number.isInteger(amount) ? amount : amount.toFixed(2)} €`;

export default function CarDetailClient({
  id,
  initialDates,
  initialLocation,
}: {
  id: number;
  initialDates?: { dateFrom: string; dateTo: string };
  initialLocation?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState<SearchValue>({ location: initialLocation ?? "", ...(initialDates ?? defaultDateRange()) });
  const { car, isLoading, notFound, error: dateRangeError } = usePublicCar(id, { dateFrom: search.dateFrom, dateTo: search.dateTo });
  const busyDates = useCarBusyDates(id);
  const hasDateRange = Boolean(search.dateFrom && search.dateTo);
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

  const days = hasDateRange
    ? Math.round(
        (new Date(search.dateTo).getTime() - new Date(search.dateFrom).getTime()) / (1000 * 60 * 60 * 24)
      )
    : 0;

  const handleReserve = async () => {
    if (booking === "submitting" || dateRangeError || isLoading) return;
    if (!customer || !token || !car) {
      setPendingReservation(true);
      setSignInOpen(true);
      return;
    }
    setBooking("submitting");
    setBookingError(null);
    try {
      const reservation = await createCustomerReservation(token, car.automobilio_id, search.dateFrom, search.dateTo);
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

  const free = Boolean(car?.laisvas_pasirinktu_laikotarpiu);
  const status = !car
    ? null
    : dateRangeError
      ? null
      : hasDateRange
        ? { text: free ? "Laisvas jūsų datomis" : "Užimtas jūsų datomis", tone: free ? "text-ok" : "text-bad" }
        : { text: STATUS_NOTE[car.automobilio_statusas] ?? "Būsena nenurodyta", tone: car.automobilio_statusas === "laisvas" ? "text-ok" : "text-warn" };
  const fuelDetail = car
    ? [car.variklio_turis > 0 ? `${car.variklio_turis} L` : null, `${car.galia_kw} kW`].filter(Boolean).join(" · ")
    : "";
  const total = car ? days * car.kaina_parai : 0;

  return (
    // Be overflow-x-hidden ČIA - tai laužia PublicHeader "sticky" pozicionavimą (CSS elgesys: overflow-x nustatymas protėvyje sukuria naują scroll konteinerį, kuriame sticky elementas "prilimpa" tik PRIE JO, o ne prie realaus naršyklės lango).
    <div className="relative min-h-screen bg-page">
      <PublicHeader
        searchValue={search}
        onSearchChange={setSearch}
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

        {!isLoading && !notFound && dateRangeError && (
          <p role="alert" className="mt-3 rounded-xl border border-bad/40 bg-bad-soft p-4 text-[13px] text-bad">{dateRangeError}</p>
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
                    when={hasDateRange ? `${shortDateLabel(search.dateFrom)}, nuo ${DEFAULT_PICKUP_HOUR}:00` : `nuo ${DEFAULT_PICKUP_HOUR}:00`}
                  />
                  <PlaceCard
                    title="Grąžinimas"
                    place={car.lokacija.pavadinimas}
                    address={car.lokacija.adresas}
                    when={hasDateRange ? `${shortDateLabel(search.dateTo)}, iki ${RETURN_BY_HOUR}:00` : `iki ${RETURN_BY_HOUR}:00`}
                  />
                </div>
              )}
            </div>

            <aside className="h-fit overflow-hidden rounded-2xl border border-line bg-s1 lg:sticky lg:top-[88px] lg:self-start">
              <div className="flex items-baseline justify-between border-b border-line bg-gradient-to-b from-petrol/30 to-transparent px-5 py-4">
                <span className="text-[13px] text-muted">Kaina</span>
                <span>
                  <span className="font-num text-[32px] leading-none text-fg">{car.kaina_parai} €</span>{" "}
                  <span className="text-[12px] text-muted">/ parai</span>
                </span>
              </div>

              <div className="p-5">
                {bookedReservation ? (
                  <>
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
                        <span className="font-num text-[24px] text-fg">{bookedReservation.viso_kaina} €</span>
                      </div>
                    </div>
                    <Link
                      href="/paskyra"
                      className="flex h-12 w-full items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
                    >
                      Peržiūrėti Mano paskyroje
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="mb-2 text-[13px] font-semibold text-fg">Nuomos laikotarpis</p>
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      <DatePicker
                        label="Nuo"
                        value={search.dateFrom}
                        onChange={(v) =>
                          setSearch((s) => ({
                            ...s,
                            dateFrom: v,
                            // "Iki" negali likti <= naujos "Nuo" - kitaip trumpam
                            // atsiranda negaliojantis intervalas ir serveris grąžina
                            // 400, kol antras laukas spėja atsinaujinti.
                            dateTo: s.dateTo && s.dateTo > v ? s.dateTo : nextDay(v),
                          }))
                        }
                        allowClear={false}
                        disabledDates={busyDates}
                      />
                      <DatePicker
                        label="Iki"
                        value={search.dateTo}
                        onChange={(v) => setSearch((s) => ({ ...s, dateTo: v }))}
                        minDate={nextDay(search.dateFrom)}
                        allowClear={false}
                        maxDate={[...busyDates].filter((date) => date >= search.dateFrom).sort()[0]}
                      />
                    </div>

                    {dateRangeError && (
                      <div className="mb-3 rounded-lg border border-bad/40 bg-bad-soft px-3 py-2 text-[13px] font-medium text-bad">
                        {dateRangeError}
                      </div>
                    )}

                    {!dateRangeError && hasDateRange && !free && (
                      <div className="mb-3 rounded-lg border border-bad/40 bg-bad-soft px-3 py-2 text-[13px] font-medium text-bad">
                        Užimtas pasirinktu laikotarpiu
                      </div>
                    )}

                    {hasDateRange && free && (
                      <div className="mb-4 space-y-3 border-t border-line pt-3">
                        <div className="flex justify-between text-[13px] text-fg-soft">
                          <span className="text-muted">
                            {days} {pluralLt(days, "para", "paros", "parų")} × {car.kaina_parai} €
                          </span>
                          <span>{euro(total)}</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                          <span className="text-[16px] font-bold text-fg">Iš viso</span>
                          <span className="font-num text-[24px] text-fg">{euro(total)}</span>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={handleReserve}
                      disabled={!hasDateRange || Boolean(dateRangeError) || !car.laisvas_pasirinktu_laikotarpiu || booking === "submitting"}
                      title={
                        !hasDateRange
                          ? "Pasirink nuomos laikotarpį"
                          : !car.laisvas_pasirinktu_laikotarpiu
                            ? "Automobilis užimtas pasirinktu laikotarpiu"
                            : undefined
                      }
                      className="h-12 w-full rounded-xl bg-accent text-[15px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky disabled:cursor-not-allowed disabled:bg-s3 disabled:text-muted"
                    >
                      {booking === "submitting"
                        ? "Rezervuojama..."
                        : !customer && hasDateRange && car.laisvas_pasirinktu_laikotarpiu
                          ? "Prisijungti ir rezervuoti"
                          : "Rezervuoti"}
                    </button>
                    {bookingError && <p className="mt-2 text-center text-[12px] text-bad">{bookingError}</p>}
                    <p className="mt-3 text-center text-[12px] text-muted">
                      Rezervaciją peržiūrės ir patvirtins AutoRent darbuotojas.
                    </p>
                  </>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <PublicFooter />

      <SignInModal returnTo={`/automobiliai/${id}?${new URLSearchParams({ dateFrom: search.dateFrom, dateTo: search.dateTo })}`} isOpen={signInOpen} onSuccess={() => setSignInOpen(false)} onClose={() => { setSignInOpen(false); setPendingReservation(false); }} />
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
