"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { BookingApiError, cancelCustomerReservation, fetchCustomerReservation } from "@/api/booking";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { usePublicCar } from "@/hooks/usePublicCars";
import type { CustomerReservation } from "@/hooks/useCustomerReservations";
import { pluralLt } from "@/features/catalog/catalog";
import { isCurrent } from "@/features/reservations/grouping";
import { RETURN_BY_HOUR } from "@/features/dashboard/today";
import { cancellationLines, cancellationState } from "@/features/reservations/cancellation";
import { formatDateLong, formatMoney, pickupTime, stageLabel } from "@/features/reservations/format";
import { buildTimeline, stepAccessibilityLabel } from "@/features/reservations/timeline";
import PublicPageShell from "./PublicPageShell";

export default function ReservationDetails({ id, submitted }: { id: number; submitted: boolean }) {
  const { token, isLoading } = useCustomerAuth();
  return (
    <PublicPageShell>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
        <Link href="/paskyra?tab=rezervacijos" className="text-sm text-sky hover:underline">Grįžti į rezervacijas</Link>
        {isLoading ? <p role="status">Kraunama…</p> : token
          ? <Details key={`${token}:${id}`} token={token} id={id} submitted={submitted} />
          : <p>Norėdami peržiūrėti rezervaciją, prisijunkite.</p>}
      </main>
    </PublicPageShell>
  );
}

function Details({ token, id, submitted }: { token: string; id: number; submitted: boolean }) {
  const [reservation, setReservation] = useState<CustomerReservation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchCustomerReservation(token, id, controller.signal).then((value) => {
      if (!controller.signal.aborted) setReservation(value);
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      if (failure instanceof BookingApiError && failure.status === 404) setMissing(true);
      else setError(failure instanceof Error ? failure.message : "Nepavyko įkelti rezervacijos.");
    });
    return () => controller.abort();
  }, [id, reload, token]);

  // Svetima ir neegzistuojanti rezervacija atrodo vienodai; kartoti užklausos nėra prasmės.
  if (missing) return <p role="alert">Tokios rezervacijos jūsų paskyroje nėra.</p>;
  if (error) return (
    <p role="alert" className="text-bad">{error}{" "}
      <button type="button" className="underline" onClick={() => { setError(null); setReload(reload + 1); }}>Bandyti dar kartą</button>
    </p>
  );
  if (!reservation) return <p role="status">Kraunama rezervacija…</p>;
  return <ReservationView reservation={reservation} token={token} submitted={submitted} onUpdate={setReservation} />;
}

function ReservationView({ reservation, token, submitted, onUpdate }: {
  reservation: CustomerReservation; token: string; submitted: boolean;
  onUpdate: (reservation: CustomerReservation) => void;
}) {
  const [open, setOpen] = useState(false);
  const state = cancellationState(reservation);
  const help = reservation.veiksmai?.includes("rasyti_pagalbai");
  const extras = reservation.paslaugos ?? [];
  const section = "space-y-3 rounded-xl border border-line bg-s1 p-5";
  return (
    <>
      {submitted && <p role="status" className="font-semibold text-ok">Rezervacija pateikta</p>}
      <header className={section}>
        <p className="text-sm text-muted">Rezervacija Nr. {reservation.rezervacijos_id}</p>
        <h1 className="text-2xl font-bold text-fg">{reservation.marke} {reservation.modelis}</h1>
        <p className="font-medium text-sky">{stageLabel(reservation.etapas)}</p>
      </header>
      <section className={section}>
        <h2 className="font-semibold">Eiga</h2>
        <ol className="space-y-2 border-l border-line pl-4">
          {buildTimeline(reservation).map((step) => (
            <li key={step.key} aria-label={stepAccessibilityLabel(step)} aria-current={step.state === "current" ? "step" : undefined}
              className={step.state === "failed" ? "text-bad" : step.state === "current" ? "font-semibold text-sky" : step.state === "upcoming" ? "text-muted" : "text-fg"}>
              {step.label}{step.detail && <div className="text-sm">{step.detail}</div>}
            </li>
          ))}
        </ol>
      </section>
      <section className={section}>
        <h2 className="font-semibold">Paėmimas ir grąžinimas</h2>
        <dl className="space-y-2 text-sm">
          <Row label="Paėmimas" value={`${formatDateLong(reservation.rezervacijos_pradzia)} · ${pickupTime(reservation.paemimo_valanda)}`} />
          {isCurrent(reservation) && <CurrentBranch carId={reservation.automobilio_id} />}
          <Row label="Grąžinimas" value={`${formatDateLong(reservation.rezervacijos_pabaiga)} · iki ${RETURN_BY_HOUR}:00`} />
        </dl>
      </section>
      <section className={section}>
        <h2 className="font-semibold">Kaina ir sąlygos</h2>
        <dl className="space-y-2 text-sm">
          <Row label="Trukmė" value={`${reservation.dienu_skaicius} ${pluralLt(reservation.dienu_skaicius, "para", "paros", "parų")}`} />
          <Row label="Kaina parai" value={formatMoney(reservation.kaina_parai)} />
          {extras.length ? extras.map((extra) => (
            <Row key={extra.kodas} label={`${extra.pavadinimas} · ${formatMoney(extra.kaina_parai)} / parai`} value={formatMoney(extra.suma)} />
          )) : <Row label="Paslaugos" value="–" />}
          <Row label="Iš viso" value={formatMoney(reservation.viso_kaina)} />
          <Row label="Sąlygų versija" value={reservation.salygu_versija ?? "–"} />
          {reservation.atsaukimo_tipas && <Row label="Atšaukė" value={reservation.atsaukimo_tipas === "klientas" ? "Klientas" : reservation.atsaukimo_tipas === "darbuotojas" ? "AutoRent" : "–"} />}
          {reservation.atsaukimo_mokestis != null && <Row label="Atšaukimo mokestis" value={formatMoney(reservation.atsaukimo_mokestis)} />}
        </dl>
      </section>
      {state.kind === "available" && (
        <div className="space-y-1 text-sm text-muted">
          {cancellationLines(state.preview).map((line) => <p key={line}>{line}</p>)}
        </div>
      )}
      {state.kind === "branch" && <p className="text-sm text-muted">Dėl rezervacijos atšaukimo kreipkitės į padalinį.</p>}
      <div className="flex flex-wrap gap-3">
        {state.kind === "available" && <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-bad px-4 py-2 text-bad">Atšaukti rezervaciją</button>}
        {help && <Link href={`/paskyra?tab=pastas&pagalba=${reservation.rezervacijos_id}`} className="rounded-lg border border-line px-4 py-2 text-sky">Reikia pagalbos dėl šios nuomos</Link>}
      </div>
      {open && <CancelReservationDialog reservation={reservation} token={token} onClose={() => setOpen(false)} onUpdate={onUpdate} />}
    </>
  );
}

function CurrentBranch({ carId }: { carId: number }) {
  const { car } = usePublicCar(carId);
  return <Row label="Dabartinis automobilio padalinys"
    value={car?.lokacija ? `${car.lokacija.pavadinimas} · ${car.lokacija.adresas}` : "–"} />;
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4"><dt className="text-muted">{label}</dt><dd className="text-right font-medium">{value}</dd></div>;
}

function CancelReservationDialog({ reservation, token, onClose, onUpdate }: {
  reservation: CustomerReservation; token: string; onClose: () => void;
  onUpdate: (reservation: CustomerReservation) => void;
}) {
  const [working, setWorking] = useState(false);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);
  const conflictMessage = useRef<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const state = cancellationState(reservation);
  useEffect(() => () => controller.current?.abort(), []);

  async function submit(refreshOnly = false) {
    if (busy.current || (!refreshOnly && (refreshRequired || state.kind !== "available"))) return;
    busy.current = true;
    setWorking(true);
    setMessage(null);
    const request = new AbortController();
    controller.current = request;
    try {
      if (!refreshOnly && state.kind === "available") {
        try {
          const updated = await cancelCustomerReservation(token, reservation.rezervacijos_id, state.preview.mokestis);
          if (!request.signal.aborted) {
            onUpdate(updated);
            onClose();
          }
          return;
        } catch (failure) {
          if (!(failure instanceof BookingApiError && failure.status === 409)) throw failure;
          if (request.signal.aborted) return;
          conflictMessage.current = failure.message;
          setRefreshRequired(true);
        }
      }
      const updated = await fetchCustomerReservation(token, reservation.rezervacijos_id, request.signal);
      if (request.signal.aborted) return;
      onUpdate(updated);
      setRefreshRequired(false);
      setMessage(conflictMessage.current);
    } catch (failure) {
      if (!request.signal.aborted) setMessage(failure instanceof Error ? failure.message : "Nepavyko atšaukti rezervacijos.");
    } finally {
      busy.current = false;
      if (!request.signal.aborted) setWorking(false);
    }
  }

  return (
    <Dialog open onClose={() => { if (!busy.current) onClose(); }} className="relative z-50">
      <div className="fixed inset-0 bg-black/70" aria-hidden />
      <div className="fixed inset-0 grid place-items-center overflow-y-auto p-4">
        <DialogPanel className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-s1 p-5 text-fg">
          <DialogTitle className="text-lg font-semibold">Atšaukti rezervaciją?</DialogTitle>
          {state.kind === "available" && !refreshRequired
            ? cancellationLines(state.preview).map((line) => <p key={line}>{line}</p>)
            : !refreshRequired && !message && <p>Šios rezervacijos savitarnoje atšaukti nebegalima.</p>}
          {message && <p role="alert" className="text-warn">{message}</p>}
          <div className="flex flex-wrap gap-3">
            {refreshRequired ? <button type="button" disabled={working} className="text-sky underline" onClick={() => void submit(true)}>Atnaujinti sąlygas</button>
              : state.kind === "available" && <button type="button" disabled={working} onClick={() => void submit()} className="rounded-lg border border-bad px-3 py-2 text-bad disabled:opacity-50">
                {working ? "Atšaukiama…" : "Patvirtinti atšaukimą"}
              </button>}
            <button type="button" disabled={working} onClick={onClose} className="rounded-lg border border-line px-3 py-2 disabled:opacity-50">Uždaryti</button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}