"use client";

import { localISO } from "@/utils/formatLt";

import { useMemo, useState } from "react";
import BaseModal from "@/app/components/BaseModal";
import { useCreateInvoiceMutation } from "@/store/autorentApi";
import type { OrderOut, InvoiceOut } from "@/store/autorentApi";
import { orderSnapshot } from "@/utils/editSnapshot";
import { formatApiError } from "@/utils/formatApiError";

interface Props {
  orders: OrderOut[];
  invoices: InvoiceOut[];
  getClientName: (id: number) => string;
  getCarName: (id: number) => string;
  onCreated: () => Promise<void> | void;
}

const inputClass =
  "border border-line bg-s2 text-fg px-3 py-2 rounded-lg w-full text-sm focus:outline-none focus:border-sky focus:ring-1 focus:ring-sky/50 transition";

// Mygtukas + modalas sąskaitos išrašymui - sąrašas rodo TIK užsakymus, kurie DAR NETURI sąskaitos (žr. availableOrders žemiau), kad staff negalėtų bandyti išrašyti dviejų sąskaitų tam pačiam užsakymui iš šio puslapio.
export default function CreateInvoiceButton({
  orders,
  invoices,
  getClientName,
  getCarName,
  onCreated,
}: Props) {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState<number | "">("");
  const [original, setOriginal] = useState<OrderOut | undefined>();
  const [total, setTotal] = useState<number>(0);
  const [date, setDate] = useState(() => localISO(new Date()));
  const [createInvoice, { isLoading }] = useCreateInvoiceMutation();

  // Siūlomi tik užsakymai be sąskaitos; atšauktam užsakymui jos išrašyti negalima (invoice.py create_invoice).
  const availableOrders = useMemo(
    () => orders.filter((o) => o.uzsakymo_busena !== "atšaukta" && !invoices.some((inv) => inv.order_id === o.uzsakymo_id)),
    [orders, invoices]
  );

  // Atidarant modalą laukai VISADA atstatomi į pradinę būseną - be šito ankstesnio bandymo likučiai (pasirinktas užsakymas/suma) liktų rodomi, net jei tas užsakymas tarp dviejų atidarymų jau nusąskaitytas.
  const handleOpen = () => {
    setOrderId("");
    setOriginal(undefined);
    setTotal(0);
    setDate(localISO(new Date()));
    setError(null);
    setOpen(true);
  };

  // Pasirinkus užsakymą, suma IŠ KARTO užpildoma jo bendra_kaina - staff gali ją PATS pakoreguoti žemiau, tai tik patogus pradinis pasiūlymas, ne fiksuota reikšmė.
  const handleSelectOrder = (id: number) => {
    setOrderId(id);
    const order = availableOrders.find((o) => o.uzsakymo_id === id);
    setOriginal(order);
    if (order) setTotal(Number(order.bendra_kaina));
  };

  const handleSubmit = async () => {
    setNotice(null);
    setError(null);
    if (!orderId || !original) {
      setError("Pasirinkite užsakymą.");
      return;
    }
    if (!Number.isFinite(total) || total < 0) {
      setError("Sąskaitos suma turi būti neneigiama.");
      return;
    }
    try {
      await createInvoice({
        invoiceCreate: {
          order_id: Number(orderId),
          pradine_busena: orderSnapshot(original),
          total,
          invoice_date: date,
        },
      }).unwrap();
      await onCreated();
      setOpen(false);
      setNotice("Sąskaita sėkmingai išrašyta.");
    } catch (err) {
      // formatApiError, NE fiksuotas tekstas - backend'as gali grąžinti KONKREČIĄ, veiksmingą priežastį (pvz. "Šis užsakymas jau turi sąskaitą", kai dvi sesijos išrašo vienu metu), kurią staff turi pamatyti, ne bendrą "klaida" pranešimą.
      setError(formatApiError(err, "Klaida išrašant sąskaitą."));
      console.error(err);
    }
  };

  return (
    <>
      <button
        className="bg-petrol hover:bg-petrol-hover text-white text-sm font-medium px-4 py-2 rounded-lg transition"
        onClick={handleOpen}
      >
        + Nauja sąskaita
      </button>

      {notice && <p role="status" className="text-sm text-fg">{notice}</p>}
      {open && (
        <BaseModal
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Nauja sąskaita"
          actions={
            <>
              <button
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-lg text-sm bg-s2 border border-line text-muted hover:text-fg transition"
              >
                Atšaukti
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading || !orderId}
                className="px-4 py-2 rounded-lg text-sm bg-petrol text-white font-medium hover:bg-petrol-hover transition disabled:opacity-50"
              >
                Išrašyti
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 gap-4 py-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-fg">
                Užsakymas<span className="text-red-500 ml-1">*</span>
              </label>
              <select
                aria-label="Užsakymas" value={orderId}
                onChange={(e) => handleSelectOrder(Number(e.target.value))}
                className={inputClass}
              >
                <option value="" disabled hidden>
                  — Pasirinkite —
                </option>
                {availableOrders.map((o) => (
                  <option key={o.uzsakymo_id} value={o.uzsakymo_id}>
                    #{o.uzsakymo_id} — {getClientName(o.kliento_id)} — {getCarName(o.automobilio_id)} ({o.bendra_kaina} €)
                  </option>
                ))}
              </select>
              {availableOrders.length === 0 && (
                <p className="text-xs text-muted mt-1">
                  Nėra užsakymų, kuriems galima išrašyti sąskaitą.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-fg">Suma (€)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                aria-label="Suma eurais" value={total}
                onChange={(e) => setTotal(Number(e.target.value))}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-fg">Sąskaitos data</label>
              <input
                type="date"
                aria-label="Sąskaitos data" value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
        </BaseModal>
      )}
    </>
  );
}
