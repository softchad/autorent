"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmHold, fetchHold, fetchQuote, fetchTerms, releaseHold } from "@/api/booking";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { usePublicCar } from "@/hooks/usePublicCars";
import { bookingSearchParams } from "@/features/booking/bookingSearch";
import { confirmationAttempt, confirmationParams } from "@/features/booking/confirmation";
import { confirmErrorKind } from "@/features/booking/confirmErrors";
import { clockOffsetMs, remainingMs, remainingSeconds, timerPhase } from "@/features/booking/holdTimer";
import type { HoldOut, QuoteOut, TermsOut } from "@/store/autorentApi";
import PublicHeader from "./PublicHeader";
import type { SearchValue } from "./SearchForm";
import { pluralLt } from "@/features/catalog/catalog";
import { shortDateLabel } from "@/features/dashboard/today";
import { buildAutomobiliaiHref } from "@/utils/publicSearch";
import PublicFooter from "./PublicFooter";

type Attempt = ReturnType<typeof confirmationAttempt>;
type Details = { quote: QuoteOut; terms: TermsOut };
const euro = (amount: number) => `${amount.toLocaleString("lt-LT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export default function ConfirmBookingClient({ carId }: { carId: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState<SearchValue>({ location: "", dateFrom: "", dateTo: "" });
  const { holdId } = confirmationParams(carId, params);
  const { customer, token, isLoading } = useCustomerAuth();
  return (
    <div className="min-h-screen bg-page">
      <PublicHeader searchValue={search} onSearchChange={setSearch} onSearchSubmit={() => router.push(buildAutomobiliaiHref(search))} />
      <main className="mx-auto max-w-[440px] px-4 py-10 sm:px-0">
        {isLoading ? <p role="status">Kraunama…</p> : token && customer && holdId ? (
          <Confirmation key={`${customer.kliento_id}:${params.toString()}`} carId={carId} token={token}
            storageKey={`booking-confirm:${customer.kliento_id}:${holdId}`} params={params} holdId={holdId} />
        ) : (
          <p>Laikymas nepasiekiamas. <Link className="text-sky underline" href={`/automobiliai/${carId}`}>Grįžti į automobilio puslapį</Link></p>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}

function Confirmation({ carId, token, storageKey, params, holdId }: {
  carId: number; token: string; storageKey: string; params: URLSearchParams; holdId: number;
}) {
  const router = useRouter();
  const { car } = usePublicCar(carId);

  const [hold, setHold] = useState<HoldOut | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [details, setDetails] = useState<Details | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retry, setRetry] = useState(0);
  const [holdRetry, setHoldRetry] = useState(0);
  const [holdLoadFailed, setHoldLoadFailed] = useState(false);
  const [replay, setReplay] = useState<Attempt | null>(null);
  const attempt = useRef<Attempt | undefined>(undefined);
  const activeHold = useRef<HoldOut | null>(null);
  const offset = useRef(0);
  const sending = useRef(false);
  const unresolved = useRef(false);
  const finished = useRef(false);
  const mounted = useRef(false);
  const { draft, location } = confirmationParams(carId, params, hold ? { from: hold.pradzia, to: hold.pabaiga } : undefined);
  const query = bookingSearchParams(draft, location).toString();
  const back = `/automobiliai/${carId}${query ? `?${query}` : ""}`;
  const extrasKey = draft?.extras.join(",") ?? "";

  useEffect(() => {
    mounted.current = true;
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as { attempt: Attempt; pending: boolean } | null;
      if (stored?.attempt?.holdId === holdId) {
        attempt.current = stored.attempt;
        unresolved.current = stored.pending;
        if (stored.pending) setReplay(stored.attempt);
      }
    } catch {
      sessionStorage.removeItem(storageKey);
    }
    return () => {
      mounted.current = false;
      const current = activeHold.current;
      if (current?.automobilio_id === carId && current.busena === "aktyvus" && !finished.current && !sending.current && !unresolved.current &&
          remainingMs(current.galioja_iki, Date.now(), offset.current) > 0) {
        void releaseHold(token, holdId).catch(() => {});
      }
    };
  }, [carId, holdId, storageKey, token]);

  useEffect(() => {
    const controller = new AbortController();
    setHoldLoadFailed(false);
    setError(null);
    fetchHold(token, holdId, controller.signal).then((value) => {
      if (controller.signal.aborted) return;
      activeHold.current = value;
      if (value.automobilio_id !== carId) {
        setError("Laikymas nepriklauso šiam automobiliui.");
        return;
      }
      offset.current = clockOffsetMs(value.serverio_laikas, Date.now());
      setRemaining(value.busena === "aktyvus" ? remainingMs(value.galioja_iki, Date.now(), offset.current) : 0);
      setHold(value);
    }).catch((failure) => {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : "Nepavyko įkelti laikymo.");
        setHoldLoadFailed(true);
      }
    });
    return () => controller.abort();
  }, [carId, holdId, token, holdRetry]);

  useEffect(() => {
    if (hold?.busena !== "aktyvus") return;
    const update = () => setRemaining(remainingMs(hold.galioja_iki, Date.now(), offset.current));
    const timer = window.setInterval(update, 500);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [hold]);

  useEffect(() => {
    if (hold?.busena !== "aktyvus") return;
    const controller = new AbortController();
    Promise.all([
      fetchQuote({ carId, from: hold.pradzia, to: hold.pabaiga, extras: extrasKey ? extrasKey.split(",") : [] }, controller.signal),
      fetchTerms(controller.signal),
    ]).then(([quote, terms]) => {
      if (!controller.signal.aborted) setDetails({ quote, terms });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Nepavyko įkelti kainos ir sąlygų.");
    });
    return () => controller.abort();
  }, [carId, extrasKey, hold, retry]);

  function refreshDetails() {
    setDetails(null);
    setAccepted(false);
    setRetry((count) => count + 1);
  }

  async function submit() {
    if (sending.current || finished.current || !hold || !draft) return;
    const active = hold.busena === "aktyvus" && remainingMs(hold.galioja_iki, Date.now(), offset.current) > 0;
    if (!replay && (!active || !accepted || !details)) return;
    const request = replay ?? (details && confirmationAttempt({
      holdId, extras: draft.extras, pickupHour: draft.pickupHour,
      termsVersion: details.terms.versija, expectedTotal: details.quote.viso,
    }, attempt.current));
    if (!request) return;
    sending.current = true;
    unresolved.current = true;
    attempt.current = request;
    sessionStorage.setItem(storageKey, JSON.stringify({ attempt: request, pending: true }));
    setError(null);
    setSubmitting(true);
    try {
      const reservation = await confirmHold(token, request);
      finished.current = true;
      sessionStorage.removeItem(storageKey);
      if (mounted.current) router.replace(`/paskyra/rezervacijos/${reservation.rezervacijos_id}?pateikta=1`);
    } catch (failure) {
      const kind = confirmErrorKind(failure);
      unresolved.current = kind === "uncertain";
      sessionStorage.setItem(storageKey, JSON.stringify({ attempt: request, pending: unresolved.current }));
      if (!mounted.current) return;
      setReplay(unresolved.current ? request : null);
      if (kind === "expired") {
        finished.current = true;
        router.replace(back);
      } else if (kind === "conflict") {
        refreshDetails();
        const latest = await fetchHold(token, holdId).catch(() => null);
        if (!mounted.current) return;
        if (latest?.automobilio_id === carId && latest.busena === "panaudotas") {
          activeHold.current = latest;
          setHold(latest);
          setRemaining(0);
          setError(null);
          return;
        }
      }
      setError(kind === "uncertain" ? "Patvirtinimo rezultatas nežinomas. Pakartokite patvirtinimą."
        : kind === "limited" ? "Per daug bandymų. Pabandykite vėliau." : failure instanceof Error ? failure.message : "Nepavyko patvirtinti rezervacijos.");
    } finally {
      sending.current = false;
      if (mounted.current) setSubmitting(false);
    }
  }

  async function cancel() {
    if (sending.current || finished.current) return;
    finished.current = true;
    const current = activeHold.current;
    if (!unresolved.current && (!current || (current.automobilio_id === carId && current.busena === "aktyvus" && remaining > 0))) {
      await releaseHold(token, holdId).catch(() => {});
    }
    router.replace(back);
  }

  const used = hold?.busena === "panaudotas" && !replay;
  const days = details?.quote.paru_skaicius ?? 0;
  const daysLabel = `${days} ${pluralLt(days, "para", "paros", "parų")}`;
  if (used) return (
    <section className="space-y-4 rounded-2xl border border-line bg-s1 p-5 text-fg">
      <h1 className="text-xl font-semibold">Rezervacija jau patvirtinta</h1>
      <Link href="/paskyra?tab=rezervacijos" className="text-sky underline">Peržiūrėti rezervacijas paskyroje</Link>
    </section>
  );
  const expired = hold !== null && remaining <= 0;
  const seconds = remainingSeconds(remaining);
  const timer = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <section className="space-y-4 rounded-2xl border border-line bg-s1 p-5 text-fg">
      <h1 className="text-xl font-semibold">Patvirtinkite rezervaciją</h1>
      {car && <p className="font-semibold">{car.marke} {car.modelis}</p>}
      {draft && <p className="text-sm text-muted">{shortDateLabel(draft.from)} – {shortDateLabel(draft.to)} · Paėmimas {draft.pickupHour}:00</p>}
      {hold && !expired && <p role="timer" className={timerPhase(remaining) === "critical" ? "text-bad" : "text-sky"}>
        Laikymas galioja {timer}
      </p>}
      {expired && !replay && <p role="status">Laikymas nebegalioja.</p>}
      {!hold && !error && <p role="status" className="text-muted">Įkeliamas laikymas…</p>}
      {hold && !draft && <p role="alert" className="text-bad">Nuorodoje trūksta galiojančių rezervavimo pasirinkimų.</p>}
      {error && <p role="alert" className="text-bad">{error}{" "}
        {holdLoadFailed && <button type="button" className="underline" onClick={() => setHoldRetry((value) => value + 1)}>Bandyti dar kartą</button>}
      </p>}
      {hold && !expired && !details && !replay && <button type="button" className="text-sky underline" onClick={refreshDetails}>
        Atnaujinti kainą ir sąlygas
      </button>}
      {details && !expired && !replay && (
        <>
          <dl className="space-y-2 border-y border-line py-3 text-sm">
            <div className="flex justify-between"><dt>Nuoma · {daysLabel} × {euro(details.quote.kaina_parai)}</dt><dd>{euro(details.quote.nuomos_suma)}</dd></div>
            {details.quote.paslaugos.map((extra) => (
              <div key={extra.kodas} className="flex justify-between"><dt>{extra.pavadinimas} · {daysLabel} × {euro(extra.kaina_parai)}</dt><dd>{euro(extra.suma)}</dd></div>
            ))}
            <div className="flex justify-between font-semibold"><dt>Iš viso</dt><dd>{euro(details.quote.viso)}</dd></div>
          </dl>
          <div className="space-y-2 text-sm">
            <h2 className="font-semibold">Nuomos sąlygos</h2>
            <p className="text-muted">Versija {details.terms.versija}</p>
            {details.terms.skyriai.map((section) => (
              <details key={section.kodas}>
                <summary className="cursor-pointer">{section.pavadinimas}</summary>
                <ul className="list-disc space-y-1 py-2 pl-5">{section.punktai.map((point, index) => <li key={index}>{point}</li>)}</ul>
              </details>
            ))}
          </div>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={accepted} disabled={submitting} onChange={(event) => setAccepted(event.target.checked)} />
            Sutinku su nuomos sąlygomis
          </label>
        </>
      )}
      <div className="flex flex-wrap gap-3">
        {(!expired || replay) && <button type="button" onClick={submit}
          disabled={submitting || !hold || !draft || (!replay && (!accepted || !details))}
          className="flex-1 rounded-xl bg-accent px-4 py-3 font-semibold text-on-accent disabled:opacity-50">
          {submitting ? "Patvirtinama…" : replay ? "Pakartoti patvirtinimą" : "Patvirtinti rezervaciją"}
        </button>}
        <button type="button" disabled={submitting} onClick={cancel} className="rounded-xl border border-line px-4 py-3 disabled:opacity-50">
          {expired || !hold ? "Grįžti" : "Atšaukti"}
        </button>
      </div>
    </section>
  );
}
