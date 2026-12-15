"use client";

import { useDeleteConfirmation } from "@/app/components/staff/useDeleteConfirmation";

import { formatLt, localISO } from "@/utils/formatLt";

import { useState } from "react";
import DataTable from "@/app/components/DataTable";
import { ActionButtons } from "@/app/components/ActionButtons";
import EntityModal from "@/app/components/staff/EntityModal";
import StatusBadge from "@/app/components/StatusBadge";
import LoadingScreen from "@/app/components/LoadingScreen";
import { useOrdersData } from "@/hooks/useOrdersData";
import type { OrderOut } from "@/store/autorentApi";
import CreateEntityButton from "@/app/components/staff/CreateEntityButton";
import { orderSnapshot } from "@/utils/editSnapshot";
import { formatApiError } from "@/utils/formatApiError";
import {
  autorentApi,
  useCreateInvoiceMutation,
  useGetAllInvoicesQuery,
  useGetCurrentUserQuery,
} from "@/store/autorentApi";
import { FiFile } from "react-icons/fi";

// Užsakymų administravimas (sąrašas/paieška/statuso filtras/sąskaitos išrašymas/CRUD per modalą).
export default function OrdersPage() {
  const { confirmDelete, confirmation } = useDeleteConfirmation();
  const [notice, setNotice] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [selected, setSelected] = useState<OrderOut | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Trinti užsakymą backend leidžia tik administratoriui (order.py delete_order).
  const { data: currentUser } = useGetCurrentUserQuery();
  const isAdmin = currentUser?.pareigos === "Administratorius";

  const [returnPrice] = autorentApi.useLazyReturnPriceQuery();
  const [createInvoice] = useCreateInvoiceMutation();
  const { data: allInvoices = [], refetch: refetchInvoices } = useGetAllInvoicesQuery();

  const {
    filtered,
    isLoading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    getClientName,
    getCarName,
    saveOrder,
    handleDelete,
    orderEditFields,
    orderFields,
    cars,
    initialEmployeeId,
  } = useOrdersData();

  const columns = [
    {
      label: "Klientas",
      accessor: (o: OrderOut) => getClientName(o.kliento_id),
      sortValue: (o: OrderOut) => getClientName(o.kliento_id),
    },
    {
      label: "Automobilis",
      accessor: (o: OrderOut) => getCarName(o.automobilio_id),
      sortValue: (o: OrderOut) => getCarName(o.automobilio_id),
    },
    { label: "Pradžia", accessor: "nuomos_data" },
    { label: "Pabaiga", accessor: "grazinimo_data" },
    {
      label: "Būsena",
      accessor: (o: OrderOut) => (
        <StatusBadge status={o.uzsakymo_busena || ""} />
      ),
      sortValue: (o: OrderOut) => o.uzsakymo_busena || null,
    },
    {
      label: "Veiksmai",
      // "o" čia yra TOS KONKREČIOS eilutės užsakymas, uždarytas (closure) šiai vienai stulpelio funkcijai.
      accessor: (o: OrderOut) => {
        const existing = allInvoices.find((inv) => inv.order_id === o.uzsakymo_id);
        return (
        <div className="flex items-center gap-1">
        {!existing && o.uzsakymo_busena !== "atšaukta" && (
        <button
          title="Išrašyti sąskaitą"
          onClick={async () => {
            setNotice(null);
            setInvoiceError(null);
            try {
              await createInvoice({
                invoiceCreate: {
                  order_id: o.uzsakymo_id,
                  pradine_busena: orderSnapshot(o),
                  total: o.bendra_kaina,
                  invoice_date: localISO(new Date()),
                },
              }).unwrap();
              await refetchInvoices();
              setInvoiceError(null);
              setNotice(`Sąskaita užsakymui #${o.uzsakymo_id} sėkmingai išrašyta!`);
            } catch (err) {
              setNotice(null);
              setInvoiceError(formatApiError(err, "Klaida išrašant sąskaitą."));
            }
          }}
          className="p-1.5 rounded-lg transition-all text-base text-dim hover:bg-amber-900/30 hover:text-amber-400"
          aria-label="Išrašyti sąskaitą"
        >
          <FiFile />
        </button>
        )}
        <ActionButtons
          show={{ view: true, edit: true, delete: isAdmin }}
          onView={() => {
            setSelected(o);
            setEditMode(false);
            setModalOpen(true);
          }}
          onEdit={() => {
            setSelected(o);
            setEditMode(true);
            setModalOpen(true);
          }}
          onDelete={() => {
            setNotice(null);
            setInvoiceError(null);
            confirmDelete(`Ar tikrai norite ištrinti užsakymą #${o.uzsakymo_id}?`, async () => {
              try {
                await handleDelete(o.uzsakymo_id);
                setNotice("Užsakymas ištrintas.");
              } catch (err) {
                throw new Error(
                  formatApiError(
                    err,
                    "Nepavyko ištrinti užsakymo. Jis gali būti susietas su kitais įrašais (pvz., sąskaitomis ar mokėjimais)."
                  )
                );
              }
            });
          }}
        />
        </div>
        );
      },
    },
  ];

  // Backend (OrderUpdate schemas/order.py) TIKRAI pritaiko TIK šiuos 3 laukus - žr. išsamų komentarą useOrdersData.ts faile prie orderEditFields. Kiti "updated" laukai (klientas/automobilis/kaina ir t.t.) ČIA sąmoningai NEsiunčiami, nes jie backend'e visada būtų ignoruojami.
  const onSave = async (updated: OrderOut) => {
    setNotice(null);
    setInvoiceError(null);
    try {
      if (updated.uzsakymo_busena === "užbaigta" && selected!.uzsakymo_busena !== "užbaigta") {
        const amount = await returnPrice({
          uzsakymoId: selected!.uzsakymo_id, grazinimoData: updated.grazinimo_data,
        }).unwrap();
        const invoice = allInvoices.find((i) => i.order_id === selected!.uzsakymo_id);
        const warning = invoice ? "\nJau išrašyta sąskaita automatiškai nesikeis." : "";
        const price = amount.toLocaleString("lt-LT", { style: "currency", currency: "EUR" });
        if (!window.confirm(
          `Patikrinkite faktinę grąžinimo datą – ${formatLt(updated.grazinimo_data)}.\nGalutinė suma – ${price}.${warning}\nUžbaigus nuomos keisti nebegalėsite. Užbaigti?`
        )) {
          throw new Error("Grąžinimas nepatvirtintas. Patikrinkite datą.");
        }
      }
      await saveOrder(selected!.uzsakymo_id, {
        pradine_busena: orderSnapshot(selected!),
        uzsakymo_busena: updated.uzsakymo_busena,
        grazinimo_data: updated.grazinimo_data,
        turi_papildomas_paslaugas: updated.turi_papildomas_paslaugas,
      });
      setNotice("Užsakymas sėkmingai išsaugotas!");
    } catch (err) {
      // META (ne alert) - EntityModal.commit() (žr. EntityModal.tsx) sugauna šią klaidą, parodo PRIE formos ir PALIEKA modalą atvirą, kad vartotojas neprarastų įvestų duomenų.
      if (err instanceof Error) throw err;
      throw new Error(formatApiError(err, "Nepavyko išsaugoti užsakymo. Patikrinkite įvestus duomenis."));
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="text-dim">
      {confirmation}
      {notice && <p role="status" className="mb-3 text-fg">{notice}</p>}
      {invoiceError && <p role="alert" className="mb-3 text-red-400">{invoiceError}</p>}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-fg">Užsakymai</h1>
        <CreateEntityButton
          buttonLabel="+ Naujas užsakymas"
          modalTitle="Naujas užsakymas"
          extraData={{ cars }}
          initial={{
            darbuotojo_id: initialEmployeeId ?? undefined,
          }}
          fields={orderFields}
          onCreate={async (data) => {
            setNotice(null);
            try {
              await saveOrder(null, data);
              setNotice("Užsakymas sėkmingai sukurtas!");
            } catch (err) {
              // META (ne alert) - EntityModal.commit() (CreateEntityButton.tsx apgaubia tą pačią logiką) sugauna šią klaidą, parodo PRIE formos ir PALIEKA modalą atvirą, kad vartotojas neprarastų įvestų duomenų.
              throw new Error(formatApiError(err, "Nepavyko sukurti užsakymo. Patikrinkite įvestus duomenis."));
            }
          }}
        />
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <input
          className="border p-2 rounded w-64"
          placeholder="Ieškoti..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Užsakymo būsena"
          className="border p-2 rounded"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {/* Reikšmės TIKSLIAI sutampa su backend'o VALID_BUSENA (schemas/order.py) - jei kuri trūktų, tos būsenos užsakymų filtras niekada nerastų, nes jų reikšmė nesutaptų su niekuo galimame sąraše. */}
          <option value="visi">Visi</option>
          <option value="laukiama">Laukiama</option>
          <option value="patvirtinta">Patvirtinta</option>
          <option value="vykdoma">Vykdoma</option>
          <option value="užbaigta">Užbaigta</option>
          <option value="atšaukta">Atšaukta</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        rowKey={(r) => r.uzsakymo_id}
      />

      {selected && (
        <EntityModal
          key={`${selected.uzsakymo_id}-${editMode}`}
          title={`#${selected.uzsakymo_id} - ${getClientName(selected.kliento_id)} (${getCarName(selected.automobilio_id)})`}
          entity={selected}
          fields={orderEditFields}
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setSelected(null);
          }}
          onSave={onSave}
          startInEdit={editMode}
          extraData={{ cars }}
        />
      )}
    </div>
  );
}
