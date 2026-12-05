import React from "react";
import { FiX } from "react-icons/fi";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";

// Bendras modalo karkasas (antraštė/turinys/apatinė dalis) - naudojamas VISUR, kur reikia modalo lango (žr. CreateInvoiceButton.tsx ir EntityModal.tsx), kad stilius nesiskirtų tarp skirtingų vietų.
type BaseModalProps = {
  title: string;
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  // Neprivaloma - kviečiantis komponentas gali parodyti modalą vien informacijai, be apatinių mygtukų (žr. "Footer" žemiau, kuris tada iš viso nerenderinamas).
  actions?: React.ReactNode;
};

// "isOpen" valdomas IŠORĖS (tėvinio komponento state) - šis komponentas tik sprendžia, RODYTI ar NE (ankstyvas "return null"), savaime savo būsenos niekada nekeičia.
// SĄMONINGAI NĖRA Escape/paspaudimo už modalo uždarymo (skirtingai nei SignInModal.tsx viešoje dalyje) - šis modalas naudojamas TIK darbuotojų CRUD formoms (EntityModal.tsx/CreateInvoiceButton.tsx, žr. aukščiau), kur atsitiktinis Escape ar paspaudimas šalia tyliai išmestų NEIŠSAUGOTĄ redaguojamą įrašą; uždarymas TIK per "X" mygtuką yra apsauga nuo šio praradimo, ne praleista funkcija.
export default function BaseModal({ title, children, isOpen, onClose, actions }: BaseModalProps) {
  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onClose={() => {}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <DialogPanel className="bg-s1 border border-line rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* Lango antraštė ir aiškus uždarymo veiksmas. */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-line shrink-0">
          <DialogTitle className="text-base font-semibold text-fg">{title}</DialogTitle>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-dim hover:text-fg hover:bg-s2 transition"
            aria-label="Uždaryti"
          >
            <FiX className="text-lg" />
          </button>
        </div>

        {/* Turinys slenka atskirai, kad veiksmai liktų pasiekiami mažame ekrane. */}
        <div className="overflow-y-auto px-6 py-4 flex-1 text-sm text-fg">
          {children}
        </div>

        {/* Veiksmai rodomi tik tada, kai langas leidžia keisti duomenis. */}
        {actions && (
          <div className="px-6 py-4 flex items-center justify-end gap-2 border-t border-line shrink-0">
            {actions}
          </div>
        )}
      </DialogPanel>
    </Dialog>
  );
}
