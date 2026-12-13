"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import InvoicePdfDocument from "./InvoicePdfDocument";
import type { InvoiceOut } from "@/store/autorentApi";
import { FiDownload } from "react-icons/fi";

interface Props {
  invoice: InvoiceOut;
}

// Mygtukas, kuris PDF sugeneruoja KLIENTO naršyklėje (ne serveryje) ir iš karto paleidžia atsisiuntimą.
export default function InvoiceDownloadButton({ invoice }: Props) {
  // Laikinas <a> elementas - standartinis naršyklės trikas Blob'ui "atsisiųsti" (naršyklė neturi API, kuris tiesiog paleistų failo išsaugojimą be nuorodos paspaudimo imitacijos).
  const [error, setError] = useState<string | null>(null);
  const handleDownload = async () => {
    setError(null);
    try {
      const blob = await pdf(<InvoicePdfDocument invoice={invoice} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `autorent-saskaita-${invoice.invoice_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      // Be šito - nepavykus PDF generavimui (pvz. naršyklės suderinamumo klaida), mygtukas atrodytų tiesiog "nieko nedarantis", be jokio ženklo, kad kažkas nepavyko.
      setError("Nepavyko sugeneruoti PDF. Pabandykite vėliau.");
      console.error(err);
    }
  };

  return (
    <>
    <button
      title="Atsisiųsti PDF"
      onClick={handleDownload}
      className="p-1.5 rounded-lg transition-all text-base text-dim hover:bg-teal-900/30 hover:text-teal-400"
      aria-label="Atsisiųsti PDF"
    >
      <FiDownload />
    </button>
    {error && <span role="alert" className="text-sm text-red-400">{error}</span>}
    </>
  );
}
