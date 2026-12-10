"use client";

import { useEffect, useState } from "react";
import { fetchRentalInfo, fetchTerms } from "@/api/booking";
import type { RentalInfoOut, TermsOut } from "@/store/autorentApi";

export default function RentalTermsContent() {
  const [data, setData] = useState<{ terms: TermsOut; info: RentalInfoOut } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchTerms(controller.signal), fetchRentalInfo(controller.signal)])
      .then(([terms, info]) => { if (!controller.signal.aborted) setData({ terms, info }); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  if (failed) return (
    <p role="alert" className="text-sm text-bad">
      Nepavyko įkelti nuomos sąlygų.{" "}
      <button type="button" className="underline" onClick={() => {
        setFailed(false);
        setAttempt((count) => count + 1);
      }}>Bandyti dar kartą</button>
    </p>
  );
  if (!data) return <p role="status" className="text-muted">Įkeliamos nuomos sąlygos…</p>;

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-sm text-muted">
        <p>Sąlygų versija {data.terms.versija}</p>
        <p>Draudimo išskaita {data.info.draudimo_isskaita_eur.toLocaleString("lt-LT")} €</p>
      </div>
      {data.terms.skyriai.map((section) => (
        <section key={section.kodas}>
          <h2 className="mb-2 text-lg font-semibold text-fg">{section.pavadinimas}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            {section.punktai.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </section>
      ))}
      <section>
        <h2 className="mb-2 text-lg font-semibold text-fg">Amžius, dokumentai ir kuras</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li>Vairuotojas turi būti sulaukęs 18 metų.</li>
          <li>Atsiimant automobilį rekomenduojame turėti rezervacijos patvirtinimą.</li>
          <li>Automobilį grąžinkite su tokiu pačiu kuro kiekiu, koks užfiksuotas perdavimo metu.</li>
        </ul>
      </section>
    </div>
  );
}
