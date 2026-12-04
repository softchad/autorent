import { ReactNode } from "react";
import { FiEye, FiEdit2, FiMail, FiTrash2, FiXCircle } from "react-icons/fi";

type ActionButtonsProps = {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onCancel?: () => void;
  onExtra?: () => void;
  show?: { view?: boolean; edit?: boolean; delete?: boolean; extra?: boolean };
  extraLabel?: string;
  extraIcon?: ReactNode;
};

// Bendras veiksmų mygtukų rinkinys lentelių eilutėms (view/edit/extra/delete) - naudojamas clients/employees/fleet/invoices/orders/reservations/dashboard puslapiuose. "show" PAKEIČIA numatytąją reikšmę VISA, NE sujungiamas su ja - jei kviečiantis puslapis nurodo "show" su TIK vienu raktu (pvz. show={{ delete: isAdmin }}), VISI kiti mygtukai (view/edit) PASISLĖPS, nes jų nebeliks objekte, ne liks numatyti "true"; tad kiekvienas "show" PRIVALO išvardinti VISUS mygtukus, kuriuos nori rodyti, net jei jų reikšmė tiesiog "true".
export function ActionButtons({
  onView,
  onEdit,
  onDelete,
  onCancel,
  onExtra,
  show = { view: true, edit: true, delete: true },
  extraLabel = "Veiksmas",
  extraIcon = <FiMail className="text-base" />,
}: ActionButtonsProps) {
  const btn = "p-1.5 rounded-lg transition-all text-[#3D4F63]";
  return (
    <div className="flex items-center gap-0.5">
      {show.view && (
        <button onClick={onView} title="Peržiūrėti" className={`${btn} hover:bg-[#0F597B]/20 hover:text-[#4BAFD4]`}>
          <FiEye className="text-base" />
        </button>
      )}
      {show.edit && (
        <button onClick={onEdit} title="Redaguoti" className={`${btn} hover:bg-emerald-900/30 hover:text-emerald-400`}>
          <FiEdit2 className="text-base" />
        </button>
      )}
      {show.extra && (
        <button onClick={onExtra} title={extraLabel} className={`${btn} hover:bg-purple-900/30 hover:text-purple-400`}>
          {extraIcon}
        </button>
      )}
      {onCancel && (
        <button onClick={onCancel} title="Atšaukti" className={`${btn} hover:bg-rose-900/30 hover:text-rose-400`}>
          <FiXCircle className="text-base" />
        </button>
      )}
      {show.delete && (
        <button onClick={onDelete} title="Ištrinti" className={`${btn} hover:bg-rose-900/30 hover:text-rose-400`}>
          <FiTrash2 className="text-base" />
        </button>
      )}
    </div>
  );
}
